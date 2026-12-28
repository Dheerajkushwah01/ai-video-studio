import * as fs from "fs";
import * as path from "path";

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  const fileName = path.basename(String(file));
  const resolved = path.resolve(/*turbopackIgnore: true*/ UPLOAD_DIR, fileName);
  const uploadRoot = path.resolve(/*turbopackIgnore: true*/ UPLOAD_DIR);
  if (!resolved.startsWith(uploadRoot + path.sep) && resolved !== uploadRoot) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!fs.existsSync(/*turbopackIgnore: true*/ resolved) || !fs.statSync(/*turbopackIgnore: true*/ resolved).isFile()) {
    return Response.json({ error: "File not found" }, { status: 404 });
  }
  const buffer = fs.readFileSync(/*turbopackIgnore: true*/ resolved);
  const ext = path.extname(resolved).toLowerCase();
  const mime: Record<string, string> = {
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
    ".flac": "audio/flac",
    ".srt": "application/x-subrip",
  };
  return new Response(buffer, {
    headers: {
      "Content-Type": mime[ext] || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600",
    },
  });
}