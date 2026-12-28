import { compare, hash } from "bcryptjs";
import { SignOptions, sign, verify } from "jsonwebtoken";
import { db } from "@/db";

// Minimal cookie helpers so we don't depend on the @types/cookie version
// shipped with the `cookie` package (which lacks serialize/parse).
function serializeCookie(name: string, value: string, options: Record<string, unknown> = {}): string {
  let cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;
  if (options.maxAge != null) cookie += `; Max-Age=${options.maxAge}`;
  cookie += options.path ? `; Path=${options.path}` : "; Path=/";
  cookie += options.sameSite ? `; SameSite=${options.sameSite}` : "; SameSite=Lax";
  if (options.secure) cookie += "; Secure";
  cookie += "; HttpOnly";
  return cookie;
}

function parseCookies(cookieHeader: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    try {
      out[name] = decodeURIComponent(val);
    } catch {
      out[name] = val;
    }
  }
  return out;
}
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me-in-production";
if (process.env.NODE_ENV === "production" && JWT_SECRET === "dev-secret-change-me-in-production") {
  // Do not throw at module load time (Next.js builds run with NODE_ENV=production).
  // Fail loudly at runtime instead so deployments with the default secret are visible.
  console.warn("[auth] WARNING: using default JWT_SECRET in production — set the JWT_SECRET env var");
}

const TOKEN_NAME = "studio_token";
const SIGN_OPTIONS: SignOptions = { expiresIn: "7d", algorithm: "HS256" };

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  imageUrl?: string | null;
}

export async function hashPassword(password: string) {
  return hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return compare(password, hash);
}

export function createToken(user: SessionUser) {
  return sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    SIGN_OPTIONS
  );
}

export function verifyToken(token: string): SessionUser | null {
  try {
    const payload = verify(token, JWT_SECRET) as SessionUser & { sub: string };
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      imageUrl: payload.imageUrl ?? undefined,
    };
  } catch {
    return null;
  }
}

export function setTokenCookie(token: string) {
  return serializeCookie(TOKEN_NAME, token, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearTokenCookie() {
  return serializeCookie(TOKEN_NAME, "", {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

export function getTokenFromRequest(headers: Headers) {
  const cookieHeader = headers.get("cookie");
  if (!cookieHeader) return null;
  const cookies = parseCookies(cookieHeader);
  return cookies[TOKEN_NAME] ?? null;
}

export async function getCurrentUser(headers: Headers): Promise<SessionUser | null> {
  const token = getTokenFromRequest(headers);
  if (!token) return null;
  const session = verifyToken(token);
  if (!session) return null;
  // Verify the user still exists.
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, session.id),
      columns: { id: true, email: true, name: true, role: true, imageUrl: true },
    });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      imageUrl: user.imageUrl ?? undefined,
    };
  } catch {
    return null;
  }
}

export function requireAuth(user: SessionUser | null): asserts user is SessionUser {
  if (!user) {
    throw new Response(JSON.stringify({ error: "Authentication required" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
}
