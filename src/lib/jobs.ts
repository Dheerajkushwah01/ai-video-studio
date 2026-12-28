export type JobType =
  | "text-to-video"
  | "image-to-video"
  | "ai-animation"
  | "image"
  | "voice"
  | "music"
  | "story-to-video"
  | "script-to-video"
  | "video-edit";

export type JobStatus = "queued" | "processing" | "completed" | "failed";

export interface Job {
  id: string;
  type: JobType;
  status: JobStatus;
  progress: number;
  resultUrl?: string;
  thumbnailUrl?: string;
  error?: string;
  meta?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

const jobs = new Map<string, Job>();

export function createJob(id: string, type: JobType): Job {
  const now = new Date().toISOString();
  const job: Job = {
    id,
    type,
    status: "queued",
    progress: 0,
    createdAt: now,
    updatedAt: now,
  };
  jobs.set(id, job);
  return job;
}

export function getJob(id: string): Job | undefined {
  return jobs.get(id);
}

export function updateJob(
  id: string,
  patch: Partial<Pick<Job, "status" | "progress" | "resultUrl" | "thumbnailUrl" | "error" | "meta">>
) {
  const job = jobs.get(id);
  if (!job) return;
  Object.assign(job, patch, { updatedAt: new Date().toISOString() });
  jobs.set(id, job);
}

export function listJobs(): Job[] {
  return Array.from(jobs.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
