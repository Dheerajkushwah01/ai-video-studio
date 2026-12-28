import { saveBuffer } from "@/lib/storage";
import { requireAuth, getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { assets } from "@/db/schema";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  const user = await getCurrentUser(req.headers);
  requireAuth(user);

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const projectId = (formData.get("projectId") as string) || null;
    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    const maxBytes = 200 * 1024 * 1024; // 200 MB
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength > maxBytes) {
      return Response.json({ error: "File too large (max 200 MB)" }, { status: 413 });
    }

    const buffer = Buffer.from(bytes);
    const { url, diskPath, size, mimeType } = saveBuffer(buffer, file.name);

    await db.insert(assets).values({
      userId: user.id,
      projectId: projectId || undefined,
      type: mimeType.startsWith("video") ? "video" : mimeType.startsWith("audio") ? "audio" : "image",
      url,
      mimeType,
      size,
    });

    return Response.json({ url, size, mimeType, name: file.name });
  } catch (err: any) {
    return Response.json({ error: err.message || "Upload failed" }, { status: 500 });
  }
}