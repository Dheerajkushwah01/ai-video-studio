import { db } from "@/db";
import { projects, generations } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req.headers);
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }
  const { id } = await params;
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, id),
    with: { generations: { orderBy: [desc(generations.createdAt)] } },
  });
  if (!project || project.userId !== user.id) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }
  return Response.json({ project });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req.headers);
  requireAuth(user);
  try {
    const { id } = await params;
    const project = await db.query.projects.findFirst({ where: eq(projects.id, id) });
    if (!project || project.userId !== user.id) {
      return Response.json({ error: "Project not found" }, { status: 404 });
    }
    await db.delete(projects).where(eq(projects.id, id));
    return Response.json({ ok: true });
  } catch (err: any) {
    return Response.json({ error: err.message || "Delete failed" }, { status: 500 });
  }
}