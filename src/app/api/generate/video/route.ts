import { randomUUID } from "crypto";
import { createJob, updateJob } from "@/lib/jobs";
import { db } from "@/db";
import { generations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { assembleVideo } from "@/lib/ai/ffmpeg";
import {
  enhancePrompt,
  generateImageFallback,
  generateVoiceFallback,
  generateMusicFallback,
  ASPECT_SIZES,
} from "@/lib/ai/pipeline";
import { requireAuth, getCurrentUser } from "@/lib/auth";
import type { JobType } from "@/lib/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type VideoOpts = {
  type?: string;
  prompt: string;
  negativePrompt?: string;
  imageUrl?: string;
  style?: string;
  aspectRatio?: string;
  duration?: number;
  resolution?: string;
  fps?: number;
  cameraMovement?: string;
  lighting?: string;
  characterConsistency?: boolean;
  voiceOver?: boolean;
  music?: boolean;
  projectId?: string;
};

function resolutionSize(resolution?: string): { width: number; height: number } {
  switch (resolution) {
    case "1080p":
      return { width: 1920, height: 1080 };
    case "4k":
      return { width: 3840, height: 2160 };
    default:
      return { width: 1280, height: 720 };
  }
}

async function processVideoJob(jobId: string, userId: string, opts: VideoOpts) {
  try {
    updateJob(jobId, { status: "processing", progress: 5 });
    await db
      .update(generations)
      .set({ status: "processing" })
      .where(eq(generations.id, jobId));

    const enhanced = await enhancePrompt(opts.prompt);
    updateJob(jobId, { progress: 15 });

    const aspect = ASPECT_SIZES[opts.aspectRatio ?? "16:9"];
    const resSize = resolutionSize(opts.resolution);
    const width = Math.min(resSize.width, aspect.width);
    const height = Math.min(resSize.height, aspect.height);

    let imageUrl = opts.imageUrl;
    if (!imageUrl) {
      const img = await generateImageFallback({
        prompt: enhanced,
        negativePrompt: opts.negativePrompt,
        width,
        height,
      });
      imageUrl = img.url;
    }
    updateJob(jobId, { progress: 40, meta: { imageUrl, enhancedPrompt: enhanced } });

    const audioUrls: string[] = [];
    if (opts.voiceOver) {
      updateJob(jobId, { progress: 50 });
      const voice = await generateVoiceFallback({ text: enhanced });
      audioUrls.push(voice.url);
    }
    if (opts.music) {
      updateJob(jobId, { progress: 62 });
      const music = await generateMusicFallback({
        prompt: `${opts.style ?? "cinematic"} background music, seamless loop`,
        duration: opts.duration ?? 5,
      });
      audioUrls.push(music.url);
    }

    updateJob(jobId, { progress: 75 });
    const result = await assembleVideo({
      segments: [{ url: imageUrl, duration: opts.duration ?? 5, type: "image" }],
      audioUrls,
      fps: opts.fps ?? 24,
      width,
      height,
    });

    updateJob(jobId, { status: "completed", progress: 100, resultUrl: result.url });
    await db
      .update(generations)
      .set({
        status: "completed",
        resultUrl: result.url,
        meta: { imageUrl, enhancedPrompt: enhanced, audioUrls },
        duration: opts.duration ?? 5,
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
    const body = (await req.json()) as VideoOpts;
    if (!body.prompt) {
      return Response.json({ error: "Prompt is required" }, { status: 400 });
    }
    const jobId = randomUUID();
    const job = createJob(jobId, (body.type ?? "text-to-video") as JobType);
    await db.insert(generations).values({
      id: jobId,
      userId: user.id,
      projectId: body.projectId || null,
      type: (body.type ?? "text-to-video") as any,
      status: "queued",
      prompt: body.prompt,
    });
    // Background processing; the client polls /api/jobs/:id.
    setImmediate(() => processVideoJob(jobId, user.id, body));
    return Response.json({ jobId, status: "queued" });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to start generation" }, { status: 500 });
  }
}