# Ultimate AI Video Studio

A free, open-source AI video-generation studio built with Next.js, Drizzle ORM, PostgreSQL, and ffmpeg.wasm. Generate cinematic videos from text prompts, animate images, create AI voice-overs and music, and edit videos — all without requiring paid APIs.

## Features

- **Text-to-Video**: Convert text prompts into videos
- **Image-to-Video**: Animate uploaded images
- **AI Animation**: 2D and 3D animated videos
- **Realistic Videos**: Cinematic, realistic scenes
- **Cartoon / Anime / 3D Animation**: Style-specific generators
- **Story-to-Video**: Turn complete stories into scenes with narration, music, subtitles
- **Script-to-Video**: Generate videos from scripts
- **AI Voice Generator**: Text-to-speech narration
- **AI Music Generator**: Background music
- **Video Editor**: Trim, merge, export videos (local ffmpeg.wasm)
- **Image Generator**: Stable Diffusion / FLUX via Hugging Face
- **Project management**: Generation history, project organization
- **Authentication**: JWT sessions, bcrypt password hashing

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Styling**: Tailwind CSS v4, Framer Motion, Lucide React
- **Database**: PostgreSQL via Drizzle ORM
- **Auth**: JWT (httpOnly cookies) + bcrypt
- **Video processing**: ffmpeg.wasm (server-side WASM, no system ffmpeg required)
- **AI providers**: Ollama (local LLM), Hugging Face Inference API (free tier), Google Gemini (free tier), ComfyUI (local GPU)

## Prerequisites

- Node.js 18+
- PostgreSQL database (Neon, Supabase, or self-hosted)
- A GitHub account (for Vercel deployment)
- A Vercel account (free tier)

## Database Setup (Neon or Supabase)

### Option A: Neon (recommended, free tier)

1. Go to https://neon.tech and create an account.
2. Create a new project (e.g., "ai-video-studio").
3. Copy the connection string from the Neon dashboard (it looks like `postgresql://<user>:<password>@<host>:5432/<db>`).
4. Save it — you'll add it to Vercel environment variables.

### Option B: Supabase

1. Go to https://supabase.com and create an account.
2. Create a new project.
3. Go to Settings → Database to find the connection string (URI format).
4. Save it — you'll add it to Vercel environment variables.

## Migration / Database Setup

This project uses **Drizzle ORM** with `drizzle-kit`. After setting up your database:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Push the schema to your database:
   ```bash
   DATABASE_URL="your_database_connection_string" npx drizzle-kit push
   ```

   This creates the `users`, `projects`, `generations`, and `assets` tables.

3. (Optional) To generate migrations instead of pushing directly:
   ```bash
   npx drizzle-kit generate
   npx drizzle-kit migrate
   ```

## Local Development

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd ai-video-studio
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

4. Fill in your values in `.env` (at minimum `DATABASE_URL` and `JWT_SECRET`).

5. Set up the database:
   ```bash
   npx drizzle-kit push
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

7. Open http://localhost:3000

## Vercel Deployment (Production)

### Step 1: Push code to GitHub

1. Create a new repository on GitHub named `ai-video-studio`.
2. Push your code:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<your-username>/ai-video-studio.git
   git push -u origin main
   ```

### Step 2: Import to Vercel

1. Go to https://vercel.com and log in.
2. Click "Add New Project".
3. Import the `ai-video-studio` repository from GitHub.
4. Select the framework preset: **Next.js**.
5. Leave build settings as defaults (Vercel detects Next.js automatically).

### Step 3: Add Environment Variables

In the Vercel project dashboard, go to **Settings → Environment Variables** and add the following:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string from Neon/Supabase |
| `JWT_SECRET` | Yes | Random secret for JWT signing (e.g., `openssl rand -base64 32`) |
| `HF_TOKEN` | No | Hugging Face Inference API token (free tier) |
| `OLLAMA_URL` | No | Local Ollama URL (default: `http://localhost:11434`) |
| `OLLAMA_MODEL` | No | Ollama model name (default: `llama3`) |
| `GEMINI_API_KEY` | No | Google Gemini API key (free tier) |
| `GEMINI_MODEL` | No | Gemini model (default: `gemini-1.5-flash`) |
| `COMFYUI_URL` | No | Local ComfyUI URL (default: `http://localhost:8188`) |
| `UPLOAD_DIR` | No | Upload directory (default: `./uploads`) |
| `FILE_URL_BASE` | No | File serving base path (default: `/api/files`) |

> **Important**: Do not commit real values to `.env`. The `.env.example` file contains variable names only. Never share API keys or passwords in chat or code.

### Step 4: Set up the production database

After deploying, run the migration against your production database:

1. Get your production `DATABASE_URL` from Neon/Supabase.
2. Run locally (or in a deployment hook):
   ```bash
   DATABASE_URL="<production_database_url>" npx drizzle-kit push
   ```

### Step 5: Visit your site

Open your Vercel deployment URL (e.g., `https://ai-video-studio.vercel.app`).

## Project Structure

```
ai-video-studio/
├── src/
│   ├── app/                 # Next.js App Router pages & API routes
│   │   ├── api/             # API routes (auth, generate, jobs, etc.)
│   │   ├── create/          # Video creation workspace
│   │   ├── dashboard/       # Dashboard
│   │   ├── login/           # Login page
│   │   ├── register/        # Register page
│   │   ├── my-projects/     # Project management
│   │   ├── settings/        # Settings & provider status
│   │   ├── ai-voice/        # AI voice generation
│   │   ├── ai-music/        # AI music generation
│   │   ├── image-generator/ # Image generation
│   │   ├── video-editor/    # Video trimming/merging
│   │   ├── layout.tsx       # Root layout with AuthProvider
│   │   └── page.tsx         # Home (redirects to dashboard)
│   ├── components/          # React components
│   │   ├── auth-provider.tsx # Auth context
│   │   ├── layout/          # Sidebar, Navbar, Shell
│   │   └── ui/              # Button, Input, Card, Badge
│   ├── db/                  # Database
│   │   ├── index.ts         # Drizzle client
│   │   └── schema.ts        # Database schema
│   ├── lib/
│   │   ├── auth.ts          # Auth helpers (JWT, cookies, passwords)
│   │   ├── storage.ts       # Local file storage
│   │   ├── jobs.ts          # In-memory job queue
│   │   └── ai/              # AI providers & pipeline
│   │       ├── providers/   # Ollama, HuggingFace, Gemini, ComfyUI
│   │       ├── registry.ts  # Provider registry
│   │       ├── pipeline.ts  # Generation pipeline
│   │       └── ffmpeg.ts    # ffmpeg.wasm video assembly
├── .env.example             # Environment variable template
├── vercel.json              # Vercel deployment config
├── drizzle.config.json      # Drizzle ORM config
├── tsconfig.json            # TypeScript config
├── package.json             # Dependencies
└── README.md
```

## Environment Variables Reference

Copy `.env.example` to `.env` and fill in your own values:

```
DATABASE_URL=postgresql://user:password@host:5432/db
JWT_SECRET=your_random_secret
HF_TOKEN=your_huggingface_token
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-1.5-flash
COMFYUI_URL=http://localhost:8188
```

## Free AI Providers

Core features work without any external API keys. The following optional providers enhance capabilities:

| Provider | Capability | Setup |
|---|---|---|
| Ollama (local) | Text generation (prompt enhancement, stories) | `ollama serve` + `ollama pull llama3` |
| Hugging Face (free tier) | Image, voice, music generation | Set `HF_TOKEN` from hf.co settings |
| Google Gemini (free tier) | Text generation | Set `GEMINI_API_KEY` from aistudio.google.com |
| ComfyUI (local GPU) | Image/video via custom workflows | Run ComfyUI locally, set `COMFYUI_URL` |

## Scripts

```bash
npm run dev          # Start development server
npm run build        # Production build
npm run start        # Start production server
npm run typecheck    # TypeScript check
npm run lint         # ESLint
```

## Security

- API keys and secrets are stored server-side only (environment variables).
- JWT sessions use httpOnly cookies.
- Passwords are hashed with bcrypt.
- Uploaded files are validated and stored outside the web root.
- No secrets are exposed to the browser.

## License

MIT
