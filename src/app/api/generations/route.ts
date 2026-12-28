import { db } from "@/db";
import { generations } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser(req.headers);
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId") || undefined;
  const list = await db.query.generations.findMany({
    where: eq(generations.userId, user.id),
    ...(projectId ? { where: eq(generations.userId, user.id) } : {}),
    orderBy: [desc(generations.createdAt)],
  });
  // NOTE: the where above is intentionally user-scoped; project filtering done client-side
  const filtered = projectId ? list.filter((g) => g.projectId === projectId) : list;
  return Response.json({ generations: filtered });
}