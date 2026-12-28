"use client";

import { useEffect, useState } from "react";
import { Folder, Play, Clock, Video, Image, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Generation = {
  id: string;
  type: string;
  status: string;
  prompt: string;
  resultUrl?: string;
  createdAt: string;
  duration?: number;
};

export default function MyProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/projects").then((r) => r.json()).then((d) => { if (!cancelled) setProjects(d.projects || []); }),
      fetch("/api/generations").then((r) => r.json()).then((d) => { if (!cancelled) setGenerations(d.generations || []); }),
    ]).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const statusBadge = (status: string) => {
    switch (status) {
      case "completed": return <Badge variant="success">Completed</Badge>;
      case "failed": return <Badge variant="unavailable">Failed</Badge>;
      case "processing": return <Badge variant="processing">Processing</Badge>;
      default: return <Badge variant="neutral">Queued</Badge>;
    }
  };

  const iconFor = (type: string) => {
    switch (type) {
      case "text-to-video": return Play;
      case "image-to-video": return Image;
      case "image": return Image;
      case "voice": return Video;
      case "music": return Video;
      default: return Video;
    }
  };

  if (loading) {
    return (
      <div className="page-transition max-w-5xl mx-auto flex flex-col items-center justify-center min-h-[40vh]">
        <RefreshCw className="w-10 h-10 animate-spin text-primary mb-4" />
        <p className="text-text-muted">Loading your projects…</p>
      </div>
    );
  }

  return (
    <div className="page-transition max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-text tracking-tight">My Projects</h1>
          <p className="text-text-muted">Your generations, assets and projects.</p>
        </div>
        <Link href="/create">
          <Button>Create New Video</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {projects.slice(0, 6).map((p) => (
          <Card key={p.id} className="hover:translate-y-[-2px]">
            <CardHeader>
              <CardTitle className="text-base">{p.name}</CardTitle>
              {p.description && <CardDescription className="text-xs">{p.description}</CardDescription>}
            </CardHeader>
            <div className="text-xs text-text-muted mb-4">
              {p.generations?.length || 0} generations
            </div>
            <Link href={`/my-projects/${p.id}`} className="text-sm font-medium text-primary hover:underline">
              Open project →
            </Link>
          </Card>
        ))}
        {projects.length === 0 && (
          <Card>
            <p className="text-text-muted text-center py-8">No projects yet. Create your first video in the studio.</p>
          </Card>
        )}
      </div>

      <div className="border-t border-border pt-6">
        <h2 className="text-lg font-semibold text-text mb-4">Recent Generations</h2>
        <div className="space-y-3">
          {generations.slice(0, 12).map((g) => {
            const Icon = iconFor(g.type);
            return (
              <Card key={g.id} className="flex items-center gap-4 p-4 group hover:bg-surface-lift/50 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-surface-lift flex items-center justify-center border border-border">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-text truncate">{g.prompt.slice(0, 70)}</div>
                  <div className="text-xs text-text-muted">{g.type}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-text-muted">{new Date(g.createdAt).toLocaleDateString()}</span>
                  {statusBadge(g.status)}
                </div>
                {g.resultUrl && (
                  <Link href={g.resultUrl} className="text-xs text-primary hover:underline ml-auto">
                    View
                  </Link>
                )}
              </Card>
            );
          })}
          {generations.length === 0 && (
            <div className="text-center py-8 text-text-muted">No generations yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
