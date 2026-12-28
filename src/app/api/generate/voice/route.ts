import { randomUUID } from "crypto";
import { createJob, updateJob } from "@/lib/jobs";
import { db } from "@/db";
import { generations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateVoiceFallback } from "@/lib/ai/pipeline";
import { requireAuth, getCurrentUser } from "@/lib/auth";
import type { JobType } from "@/lib/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type VoiceOpts = {
  type?: string;
  text: string;
  voice?: string;
  projectId?: string;
};

async function processVoiceJob(jobId: string, userId: string, opts: VoiceOpts) {
  try {
    updateJob(jobId, { status: "processing", progress: 30 });
    await db
      .update(generations)
      .set({ status: "processing" })
      .where(eq(generations.id, jobId));

    const audio = await generateVoiceFallback({
      text: opts.text,
      voice: opts.voice,
    });

    updateJob(jobId, { status: "completed", progress: 100, resultUrl: audio.url });
    await db
      .update(generations)
      .set({ status: "completed", resultUrl: audio.url })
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
    const body = (await req.json()) as VoiceOpts;
    if (!body.text) {
      return Response.json({ error: "Text is required" }, { status: 400 });
    }
    const jobId = randomUUID();
    const job = createJob(jobId, (body.type ?? "voice") as JobType);
    await db.insert(generations).values({
      id: jobId,
      userId: user.id,
      projectId: body.projectId || null,
      type: "voice",
      status: "queued",
      prompt: body.text,
    });
    setImmediate(() => processVoiceJob(jobId, user.id, body));
    return Response.json({ jobId, status: "queued" });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to start generation" }, { status: 500 });
  }
}