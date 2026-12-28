import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  // Do not crash the production build before the database is connected.
  // Auth/project APIs will fail with a clear error until DATABASE_URL is set.
  console.warn("[db] DATABASE_URL is not set yet");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __aiVideoStudioSchemaReady?: Promise<void>;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString:
      databaseUrl ?? "postgresql://user:password@localhost:5432/app_db",
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool, { schema });

// Create the tables on first use so a fresh free Postgres database
// (Neon/Supabase) works without a separate migration step.
export function ensureDbSchema(): Promise<void> {
  if (!databaseUrl) {
    return Promise.reject(
      new Error("Database is not connected yet. Set DATABASE_URL."),
    );
  }
  if (!globalForDb.__aiVideoStudioSchemaReady) {
    globalForDb.__aiVideoStudioSchemaReady = pool
      .query(
        `
        DO $$ BEGIN
          CREATE TYPE user_role AS ENUM ('user', 'admin');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
        DO $$ BEGIN
          CREATE TYPE generation_type AS ENUM (
            'text-to-video', 'image-to-video', 'ai-animation', 'image',
            'voice', 'music', 'story-to-video', 'script-to-video', 'video-edit'
          );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
        DO $$ BEGIN
          CREATE TYPE generation_status AS ENUM (
            'queued', 'processing', 'completed', 'failed'
          );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
        CREATE TABLE IF NOT EXISTS users (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          email varchar(255) NOT NULL UNIQUE,
          password_hash varchar(255) NOT NULL,
          name varchar(255) NOT NULL,
          role user_role NOT NULL DEFAULT 'user',
          image_url varchar(500),
          created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS projects (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name varchar(255) NOT NULL,
          description text,
          cover_url varchar(500),
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS generations (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
          user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          type generation_type NOT NULL,
          status generation_status NOT NULL DEFAULT 'queued',
          prompt text NOT NULL,
          model varchar(255),
          provider varchar(100),
          result_url varchar(500),
          thumbnail_url varchar(500),
          error text,
          meta jsonb,
          duration integer,
          created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS assets (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
          type varchar(50) NOT NULL,
          url varchar(500) NOT NULL,
          mime_type varchar(100),
          size integer,
          meta jsonb,
          created_at timestamptz NOT NULL DEFAULT now()
        );
        `,
      )
      .then(() => undefined)
      .catch((err) => {
        globalForDb.__aiVideoStudioSchemaReady = undefined;
        throw err;
      });
  }
  return globalForDb.__aiVideoStudioSchemaReady;
}
