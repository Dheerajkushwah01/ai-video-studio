import { db, ensureDbSchema } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, createToken, setTokenCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json();
    if (!email || !password || !name) {
      return Response.json({ error: "Email, password and name are required" }, { status: 400 });
    }
    if (password.length < 6) {
      return Response.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    await ensureDbSchema();
    const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (existing) {
      return Response.json({ error: "Email already registered" }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const [user] = await db
      .insert(users)
      .values({ email, passwordHash, name })
      .returning();

    const session = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      imageUrl: user.imageUrl ?? undefined,
    };
    const token = createToken(session);

    return new Response(JSON.stringify({ user: session }), {
      status: 201,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": setTokenCookie(token),
      },
    });
  } catch (err: any) {
    return Response.json({ error: err.message || "Registration failed" }, { status: 500 });
  }
}
