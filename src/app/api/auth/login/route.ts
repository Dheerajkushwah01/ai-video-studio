import { db, ensureDbSchema } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword, createToken, setTokenCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    await ensureDbSchema();
    const user = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (!user) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const session = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      imageUrl: user.imageUrl ?? undefined,
    };
    const token = createToken(session);

    return new Response(JSON.stringify({ user: session }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": setTokenCookie(token),
      },
    });
  } catch (err: any) {
    return Response.json({ error: err.message || "Login failed" }, { status: 500 });
  }
}
