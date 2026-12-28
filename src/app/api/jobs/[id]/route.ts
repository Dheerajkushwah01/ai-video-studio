import { getJob } from "@/lib/jobs";
import { requireAuth, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req.headers);
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }
  const { id } = await params;
  const job = getJob(id);
  if (!job) {
    return Response.json({ error: "Job not found" }, { status: 404 });
  }
  return Response.json({ job });
}