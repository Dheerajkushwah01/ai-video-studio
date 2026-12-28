import { db } from "@/db";
import { projects, generations } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser(req.headers);
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }
  const list = await db.query.projects.findMany({
    where: eq(projects.userId, user.id),
    orderBy: [desc(projects.updatedAt)],
    with: {
      generations: {
        orderBy: [desc(generations.createdAt)],
        limit: 3,
      },
    },
  });
  return Response.json({ projects: list });
}

export async function POST(req: Request) {
  const user = await getCurrentUser(req.headers);
  requireAuth(user);
  try {
    const { name, description } = await req.json();
    if (!name) {
      return Response.json({ error: "Project name is required" }, { status: 400 });
    }
    const [project] = await db
      .insert(projects)
      .values({ userId: user.id, name, description: description ?? null })
      .returning();
    return Response.json({ project }, { status: 201 });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to create project" }, { status: 500 });
  }
}