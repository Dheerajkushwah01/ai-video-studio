import { randomUUID } from "crypto";
import { createJob, updateJob } from "@/lib/jobs";
import { db } from "@/db";
import { generations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { assembleVideo } from "@/lib/ai/ffmpeg";
import { saveBuffer } from "@/lib/storage";
import {
  generateImageFallback,
  generateVoiceFallback,
  generateMusicFallback,
  buildSrt,
} from "@/lib/ai/pipeline";
import { requireAuth, getCurrentUser } from "@/lib/auth";
import type { JobType } from "@/lib/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

type ScriptOpts = {
  script: string;
  duration?: number;
  aspectRatio?: string;
  resolution?: string;
  fps?: number;
  music?: boolean;
  projectId?: string;
};

async function processScriptJob(jobId: string, userId: string, opts: ScriptOpts) {
  try {
    updateJob(jobId, { status: "processing", progress: 5 });
    await db
      .update(generations)
      .set({ status: "processing" })
      .where(eq(generations.id, jobId));

    // Each paragraph of the script becomes one scene.
    const rawScenes = opts.script.split(/\n\s*\n/).filter((s) => s.trim().length > 0);
    const scenes = rawScenes.map((text, i) => ({
      title: `Scene ${i + 1}`,
      description: text.trim(),
      imagePrompt: text.trim(),
      narration: text.trim(),
    }));
    updateJob(jobId, { progress: 20, meta: { scenes } });

    const aspect = ASPECT_SIZES[opts.aspectRatio ?? "16:9"];
    const totalDuration = opts.duration ?? 30;
    const perScene = Math.max(2, Math.round(totalDuration / scenes.length));

    const segments: { url: string; duration: number; type: "image" }[] = [];
    const audioUrls: string[] = [];
    const srtScenes: { start: number; end: number; text: string }[] = [];
    let cursor = 0;

    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      updateJob(
        jobId,
        { progress: 20 + Math.round((i / scenes.length) * 50) }
      );

      const img = await generateImageFallback({
        prompt: scene.imagePrompt,
        width: aspect.width,
        height: aspect.height,
      });
      segments.push({ url: img.url, duration: perScene, type: "image" });

      const voice = await generateVoiceFallback({ text: scene.narration });
      audioUrls.push(voice.url);

      srtScenes.push({ start: cursor, end: cursor + perScene, text: scene.narration });
      cursor += perScene;
    }

    if (opts.music) {
      updateJob(jobId, { progress: 72 });
      try {
        const music = await generateMusicFallback({
          prompt: "cinematic background music for script narration",
          duration: totalDuration,
        });
        audioUrls.push(music.url);
      } catch {
        // Music optional
      }
    }

    updateJob(jobId, { progress: 78 });
    const srtContent = buildSrt(srtScenes);
    const { url: subtitleUrl } = saveBuffer(
      Buffer.from(srtContent),
      `script-${jobId}.srt`
    );

    const result = await assembleVideo({
      segments,
      audioUrls,
      subtitleUrl,
      fps: opts.fps ?? 24,
      width: aspect.width,
      height: aspect.height,
    });

    updateJob(jobId, { status: "completed", progress: 100, resultUrl: result.url });
    await db
      .update(generations)
      .set({ status: "completed", resultUrl: result.url, duration: totalDuration })
      .where(eq(generations.id, jobId));
  } catch (err: any) {
    const message = err?.message ?? String(err);
    updateJob(jobId, { status: "failed", error: message });
    await db
      .update(generations)
      .set({ status: "failed", error: message })
      .where(eq(generations.id, jobId));
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser(req.headers);
  requireAuth(user);

  try {
    const body = (await req.json()) as ScriptOpts;
    if (!body.script) {
      return Response.json({ error: "Script text is required" }, { status: 400 });
    }
    const jobId = randomUUID();
    const job = createJob(jobId, "script-to-video");
    await db.insert(generations).values({
      id: jobId,
      userId: user.id,
      projectId: body.projectId || null,
      type: "script-to-video",
      status: "queued",
      prompt: body.script,
    });
    setImmediate(() => processScriptJob(jobId, user.id, body));
    return Response.json({ jobId, status: "queued" });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to start script generation" }, { status: 500 });
  }
}

const ASPECT_SIZES: Record<string, { width: number; height: number }> = {
  "16:9": { width: 1280, height: 720 },
  "9:16": { width: 720, height: 1280 },
  "1:1": { width: 1024, height: 1024 },
  "4:3": { width: 1024, height: 768 },
  "3:4": { width: 768, height: 1024 },
  "21:9": { width: 1344, height: 576 },
};