import { randomUUID } from "crypto";
import { createJob, updateJob } from "@/lib/jobs";
import { db } from "@/db";
import { generations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { trimVideo, mergeVideos } from "@/lib/ai/ffmpeg";
import { requireAuth, getCurrentUser } from "@/lib/auth";
import type { JobType } from "@/lib/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

type ProcessOpts = {
  action: "trim" | "merge";
  inputUrl?: string;
  inputUrls?: string[];
  startSec?: number;
  endSec?: number;
  projectId?: string;
};

async function processEditJob(jobId: string, userId: string, opts: ProcessOpts) {
  try {
    updateJob(jobId, { status: "processing", progress: 25 });
    await db
      .update(generations)
      .set({ status: "processing" })
      .where(eq(generations.id, jobId));

    let result;
    if (opts.action === "trim") {
      if (!opts.inputUrl || opts.startSec == null || opts.endSec == null) {
        throw new Error("inputUrl, startSec and endSec are required for trim");
      }
      result = await trimVideo(opts.inputUrl, opts.startSec, opts.endSec);
    } else {
      if (!opts.inputUrls || opts.inputUrls.length < 2) {
        throw new Error("At least two inputUrls are required for merge");
      }
      result = await mergeVideos(opts.inputUrls);
    }

    updateJob(jobId, { status: "completed", progress: 100, resultUrl: result.url });
    await db
      .update(generations)
      .set({
        status: "completed",
        resultUrl: result.url,
        type: "video-edit",
        meta: { action: opts.action },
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
    const body = (await req.json()) as ProcessOpts;
    const jobId = randomUUID();
    const job = createJob(jobId, "video-edit");
    await db.insert(generations).values({
      id: jobId,
      userId: user.id,
      projectId: body.projectId || null,
      type: "video-edit",
      status: "queued",
      prompt: `Video edit: ${optsAction(body.action)}`,
    });
    setImmediate(() => processEditJob(jobId, user.id, body));
    return Response.json({ jobId, status: "queued" });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to start processing" }, { status: 500 });
  }
}

function optsAction(action: string) {
  return action === "trim" ? "Trim video" : "Merge videos";
}