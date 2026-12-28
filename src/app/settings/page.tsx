"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, Database, Cpu, Layout, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  const [statuses, setStatuses] = useState<{ id: string; name: string; available: boolean; message: string; requirements: string[] }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then((data: any) => {
        setStatuses(data.providers || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="page-transition max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-text tracking-tight">Settings</h1>
          <p className="text-text-muted">Account, providers and platform configuration.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-text">Authentication</h2>
            </div>
            <p className="text-text-muted text-sm">
              JWT-based sessions, httpOnly cookies, bcrypt password hashing. API keys never leave the server.
            </p>
          </div>
        </Card>
        <Card>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Database className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-text">Storage</h2>
            </div>
            <p className="text-text-muted text-sm">
              PostgreSQL (Drizzle ORM) for projects and generation history. Files stored on local disk and served via /api/files.
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center gap-3 mb-4">
          <Cpu className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-text">AI Providers</h2>
        </div>
        <p className="text-text-muted text-sm mb-4">
          Providers are checked server-side. Set the corresponding env vars in <code className="text-primary">.env</code> to enable them. No paid API is required for core features.
        </p>
        {loading ? (
          <div className="flex items-center gap-2 text-text-muted"><span className="w-5 h-5 rounded-full border-2 border-border border-t-primary animate-spin" /></div>
        ) : (
          <div className="space-y-3">
            {statuses.map((p) => (
              <Card key={p.id} padding="md" className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={p.available ? "available" : "unavailable"} className="text-xs">{p.available ? "Available" : "Unavailable"}</Badge>
                  </div>
                  <div className="text-sm font-medium text-text">{p.name}</div>
                  <div className="text-xs text-text-muted">{p.message}</div>
                </div>
                <div className="hidden lg:flex flex-col gap-1 text-xs text-text-muted">
                  {p.requirements.map((r, i) => (
                    <div key={i} className="pl-4 border-l border-border/50">• {r}</div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Key className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-text">Environment Variables</h2>
          </div>
          <div className="space-y-3 text-sm text-text-muted">
            <div>DATABASE_URL — PostgreSQL connection (already configured)</div>
            <div>HF_TOKEN — Hugging Face Inference API token (free)</div>
            <div>OLLAMA_URL / OLLAMA_MODEL — Local LLM for prompt enhancement & stories</div>
            <div>GEMINI_API_KEY — Optional Google Gemini free tier</div>
            <div>COMFYUI_URL — Local ComfyUI instance (requires GPU)</div>
            <div>JWT_SECRET — Session signing secret (set in production)</div>
          </div>
          <div className="pt-3 text-[0.75rem] text-text-muted">
            Restart the server after changing .env so provider status updates.
          </div>
        </div>
      </Card>
    </div>
  );
}
