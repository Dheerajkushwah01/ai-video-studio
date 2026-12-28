import { randomUUID } from "crypto";
import { createJob, updateJob } from "@/lib/jobs";
import { db } from "@/db";
import { generations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateMusicFallback } from "@/lib/ai/pipeline";
import { requireAuth, getCurrentUser } from "@/lib/auth";
import type { JobType } from "@/lib/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type MusicOpts = {
  type?: string;
  prompt: string;
  duration?: number;
  projectId?: string;
};

async function processMusicJob(jobId: string, userId: string, opts: MusicOpts) {
  try {
    updateJob(jobId, { status: "processing", progress: 30 });
    await db
      .update(generations)
      .set({ status: "processing" })
      .where(eq(generations.id, jobId));

    const music = await generateMusicFallback({
      prompt: opts.prompt,
      duration: opts.duration ?? 30,
    });

    updateJob(jobId, { status: "completed", progress: 100, resultUrl: music.url });
    await db
      .update(generations)
      .set({ status: "completed", resultUrl: music.url })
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
    const body = (await req.json()) as MusicOpts;
    if (!body.prompt) {
      return Response.json({ error: "Prompt is required" }, { status: 400 });
    }
    const jobId = randomUUID();
    const job = createJob(jobId, (body.type ?? "music") as JobType);
    await db.insert(generations).values({
      id: jobId,
      userId: user.id,
      projectId: body.projectId || null,
      type: "music",
      status: "queued",
      prompt: body.prompt,
    });
    setImmediate(() => processMusicJob(jobId, user.id, body));
    return Response.json({ jobId, status: "queued" });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to start generation" }, { status: 500 });
  }
}