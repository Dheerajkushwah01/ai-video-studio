import { randomUUID } from "crypto";
import { createJob, updateJob } from "@/lib/jobs";
import { db } from "@/db";
import { generations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateImageFallback, enhancePrompt } from "@/lib/ai/pipeline";
import { requireAuth, getCurrentUser } from "@/lib/auth";
import type { JobType } from "@/lib/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type ImageOpts = {
  type?: string;
  prompt: string;
  negativePrompt?: string;
  aspectRatio?: string;
  projectId?: string;
};

async function processImageJob(jobId: string, userId: string, opts: ImageOpts) {
  try {
    updateJob(jobId, { status: "processing", progress: 25 });
    await db
      .update(generations)
      .set({ status: "processing" })
      .where(eq(generations.id, jobId));

    const enhanced = await enhancePrompt(opts.prompt);
    const size = ASPECT_SIZES[opts.aspectRatio ?? "16:9"];
    const img = await generateImageFallback({
      prompt: enhanced,
      negativePrompt: opts.negativePrompt,
      width: size.width,
      height: size.height,
    });

    updateJob(jobId, {
      status: "completed",
      progress: 100,
      resultUrl: img.url,
      meta: { enhancedPrompt: enhanced },
    });
    await db
      .update(generations)
      .set({
        status: "completed",
        resultUrl: img.url,
        prompt: enhanced,
        meta: { enhancedPrompt: enhanced },
      })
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
    const body = (await req.json()) as ImageOpts;
    if (!body.prompt) {
      return Response.json({ error: "Prompt is required" }, { status: 400 });
    }
    const jobId = randomUUID();
    const job = createJob(jobId, (body.type ?? "image") as JobType);
    await db.insert(generations).values({
      id: jobId,
      userId: user.id,
      projectId: body.projectId || null,
      type: "image",
      status: "queued",
      prompt: body.prompt,
    });
    setImmediate(() => processImageJob(jobId, user.id, body));
    return Response.json({ jobId, status: "queued" });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to start generation" }, { status: 500 });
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