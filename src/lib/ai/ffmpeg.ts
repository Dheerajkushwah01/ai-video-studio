import * as fs from "fs";
import * as path from "path";
import { randomUUID } from "crypto";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { saveBuffer } from "../storage";

const WORK_DIR = path.join(process.cwd(), "ffmpeg-work");
const CORE_URL = `file://${path.join(
  process.cwd(),
  "node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.js"
)}`;
const WASM_URL = `file://${path.join(
  process.cwd(),
  "node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.wasm"
)}`;

export function ensureWorkDir() {
  if (!fs.existsSync(WORK_DIR)) fs.mkdirSync(WORK_DIR, { recursive: true });
}

export function isFfmpegAvailable(): boolean {
  try {
    require("@ffmpeg/ffmpeg");
    return true;
  } catch {
    return false;
  }
}

interface Segment {
  url: string;
  duration: number;
  type: "image" | "video";
}

interface AssembleOptions {
  segments: Segment[];
  audioUrls?: string[];
  subtitleUrl?: string;
  fps?: number;
  width?: number;
  height?: number;
}

async function createFfmpegInstance() {
  const ffmpeg = new FFmpeg();
  await ffmpeg.load({ coreURL: CORE_URL, wasmURL: WASM_URL });
  return ffmpeg;
}

async function fetchBuffer(url: string): Promise<Buffer> {
  try {
    const disk = path.join(process.cwd(), "uploads", path.basename(url));
    if (fs.existsSync(disk)) return fs.readFileSync(disk);
  } catch {
    // fall through to fetch
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const ab = await res.arrayBuffer();
  return Buffer.from(ab);
}

function subtitleFilter(): string {
  return `subtitles=subs.srt:force_style='Fontname=DejaVu Sans,Fontsize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=1,Shadow=0,MarginV=40'`;
}

export async function assembleVideo(opts: AssembleOptions): Promise<{
  url: string;
  diskPath: string;
  size: number;
}> {
  if (opts.segments.length === 0) {
    throw new Error("No segments provided for video assembly");
  }

  const fps = opts.fps || 24;
  const width = opts.width || 1280;
  const height = opts.height || 720;

  const ffmpeg = await createFfmpegInstance();
  ensureWorkDir();
  const runId = randomUUID();
  const runDir = path.join(WORK_DIR, runId);
  fs.mkdirSync(runDir, { recursive: true });

  const inputArgs: string[] = [];
  const filterParts: string[] = [];

  try {
    for (let i = 0; i < opts.segments.length; i++) {
      const seg = opts.segments[i];
      const buffer = await fetchBuffer(seg.url);
      const ext = seg.type === "video" ? ".mp4" : ".png";
      const inName = `input_${i}${ext}`;
      await ffmpeg.writeFile(inName, buffer);
      inputArgs.push("-i", inName);

      const frames = Math.max(1, Math.round(seg.duration * fps));
      // Slow "ken burns" zoom-in so still images feel like video footage.
      filterParts.push(
        `[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},zoompan=z='min(zoom+0.0015,1.12)':d=${frames}:s=${width}x${height}:fps=${fps},format=yuv420p[v${i}]`
      );
    }

    const concatSpec =
      filterParts.map((_, i) => `[v${i}]`).join("") +
      `concat=n=${opts.segments.length}:v=1:a=0[v]`;

    let vLabel = "[v]";
    let filterComplex = `${filterParts.join(";")};${concatSpec}`;
    let subInputArgs: string[] = [];

    if (opts.subtitleUrl) {
      const subBuffer = await fetchBuffer(opts.subtitleUrl);
      await ffmpeg.writeFile("subs.srt", subBuffer);
      subInputArgs = ["-i", "subs.srt"];
      filterComplex += `;[v]${subtitleFilter()}[v2]`;
      vLabel = "[v2]";
    }

    const segmentCount = opts.segments.length;
    const audioUrls = opts.audioUrls ?? [];
    const audioInputArgs: string[] = [];
    for (let j = 0; j < audioUrls.length; j++) {
      const ab = await fetchBuffer(audioUrls[j]);
      await ffmpeg.writeFile(`audio_${j}.aac`, ab);
      audioInputArgs.push("-i", `audio_${j}.aac`);
    }

    let audioMapSpec: string | null = null;
    if (audioUrls.length === 1) {
      audioMapSpec = `-map ${segmentCount}:a`;
    } else if (audioUrls.length > 1) {
      const amixInputs = audioUrls.map((_, j) => `[${segmentCount + j}:a]`).join("");
      filterComplex += `;${amixInputs}amix=inputs=${audioUrls.length}:duration=longest[a]`;
      audioMapSpec = "-map [a]";
    }

    const args = [
      ...inputArgs,
      ...audioInputArgs,
      ...subInputArgs,
      "-filter_complex",
      filterComplex,
      "-map",
      vLabel,
      ...(audioMapSpec ? audioMapSpec.split(" ") : []),
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      ...(audioMapSpec ? ["-c:a", "aac", "-b:a", "128k"] : []),
      "-shortest",
      "-movflags",
      "+faststart",
      "output.mp4",
    ];

    await ffmpeg.exec(args);
    const data = await ffmpeg.readFile("output.mp4");
    const buffer = Buffer.from(data);
    const result = saveBuffer(buffer, `video-${runId}.mp4`);
    return result;
  } catch (err: any) {
    const message = String(err?.message ?? err);
    // Subtitle burning requires fonts absent in some WASM builds — retry without burn.
    if (opts.subtitleUrl && /subtitles|font/.test(message)) {
      return assembleVideo({ ...opts, subtitleUrl: undefined });
    }
    throw err;
  } finally {
    try {
      fs.rmSync(runDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

export async function trimVideo(inputUrl: string, startSec: number, endSec: number) {
  const ffmpeg = await createFfmpegInstance();
  ensureWorkDir();
  const runId = randomUUID();
  const runDir = path.join(WORK_DIR, runId);
  fs.mkdirSync(runDir, { recursive: true });

  try {
    const buffer = await fetchBuffer(inputUrl);
    const ext = path.extname(inputUrl) || ".mp4";
    await ffmpeg.writeFile(`input${ext}`, buffer);

    await ffmpeg.exec([
      "-i",
      `input${ext}`,
      "-ss",
      String(startSec),
      "-to",
      String(endSec),
      "-c",
      "copy",
      "output.mp4",
    ]);

    const data = await ffmpeg.readFile("output.mp4");
    return saveBuffer(Buffer.from(data), `trim-${runId}.mp4`);
  } finally {
    try {
      fs.rmSync(runDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

export async function mergeVideos(inputUrls: string[]) {
  if (inputUrls.length < 2) {
    throw new Error("At least two videos are required to merge");
  }

  const ffmpeg = await createFfmpegInstance();
  ensureWorkDir();
  const runId = randomUUID();
  const runDir = path.join(WORK_DIR, runId);
  fs.mkdirSync(runDir, { recursive: true });

  try {
    const args: string[] = [];
    for (let i = 0; i < inputUrls.length; i++) {
      const buffer = await fetchBuffer(inputUrls[i]);
      const name = `input_${i}.mp4`;
      await ffmpeg.writeFile(name, buffer);
      args.push("-i", name);
    }

    const filter = inputUrls
      .map((_, i) => `[${i}:v][${i}:a]`)
      .join("") + `concat=n=${inputUrls.length}:v=1:a=1[v][a]`;

    await ffmpeg.exec([
      ...args,
      "-filter_complex",
      filter,
      "-map",
      "[v]",
      "-map",
      "[a]",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-c:a",
      "aac",
      "output.mp4",
    ]);

    const data = await ffmpeg.readFile("output.mp4");
    return saveBuffer(Buffer.from(data), `merge-${runId}.mp4`);
  } finally {
    try {
      fs.rmSync(runDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}
