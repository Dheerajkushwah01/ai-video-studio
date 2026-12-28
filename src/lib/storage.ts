import * as fs from "fs";
import * as path from "path";
import { randomUUID } from "crypto";

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
const FILE_URL_BASE = process.env.FILE_URL_BASE || "/api/files";

export function ensureUploadDir() {
  if (!fs.existsSync(/*turbopackIgnore: true*/ UPLOAD_DIR)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ UPLOAD_DIR, { recursive: true });
  }
}

export function saveBuffer(buffer: Buffer, originalName: string): {
  url: string;
  diskPath: string;
  size: number;
  mimeType: string;
} {
  ensureUploadDir();
  const ext = path.extname(originalName).toLowerCase();
  const filename = `${randomUUID()}${ext}`;
  const diskPath = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, filename);
  fs.writeFileSync(/*turbopackIgnore: true*/ diskPath, buffer);
  const mimeType = lookupMimeType(ext);
  return {
    url: `${FILE_URL_BASE}/${filename}`,
    diskPath,
    size: buffer.length,
    mimeType,
  };
}

export function deleteFile(diskPath: string) {
  try {
    if (fs.existsSync(/*turbopackIgnore: true*/ diskPath)) fs.unlinkSync(/*turbopackIgnore: true*/ diskPath);
  } catch {
    // ignore
  }
}

export function readFile(diskPath: string): Buffer | null {
  try {
    return fs.readFileSync(/*turbopackIgnore: true*/ diskPath);
  } catch {
    return null;
  }
}

export function fileExists(diskPath: string): boolean {
  return fs.existsSync(/*turbopackIgnore: true*/ diskPath);
}

function lookupMimeType(ext: string): string {
  const map: Record<string, string> = {
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".aac": "audio/aac",
    ".srt": "application/x-subrip",
    ".txt": "text/plain",
    ".json": "application/json",
  };
  return map[ext] || "application/octet-stream";
}
