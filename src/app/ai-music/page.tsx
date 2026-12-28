"use client";

import { useState } from "react";
import { Music, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AIMusicPage() {
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(30);
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "queued" | "processing" | "completed" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState("");
  const [error, setError] = useState("");

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/generate/music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "music", prompt, duration }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Music generation failed");
      setJobId(data.jobId);
      setStatus("queued");
      pollJob(data.jobId);
    } catch (err: any) {
      setError(err.message || "Failed to start generation");
    }
  };

  const pollJob = async (id: string) => {
    const iv = setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        if (!res.ok) return;
        const data = await res.json();
        setStatus(data.job.status);
        setProgress(data.job.progress);
        if (data.job.status === "completed") {
          setResultUrl(data.job.resultUrl || "");
          clearInterval(iv);
        } else if (data.job.status === "failed") {
          setError(data.job.error || "Generation failed");
          clearInterval(iv);
        }
      } catch {
        // ignore
      }
    }, 2000);
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement("a");
    a.href = resultUrl;
    a.download = `ai-music-${Date.now()}.flac`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="page-transition max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-text tracking-tight">AI Music Generator</h1>
          <p className="text-text-muted">Create background music with open-source models (MusicGen via Hugging Face).</p>
        </div>
        <Badge variant="neutral" className="text-xs">
          Provider: Hugging Face MusicGen (free tier)
        </Badge>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <Card>
          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="space-y-2">
              <span className="label-text">Music Prompt</span>
              <Input
                placeholder="Epic cinematic orchestral track, heroic, 120 BPM, for a sci-fi trailer"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <span className="label-text">Duration (seconds)</span>
              <div className="flex gap-2">
                {[15, 30, 60].map((d) => (
                  <Button
                    key={d}
                    onClick={() => setDuration(d)}
                    variant={duration === d ? "primary" : "outline"}
                    size="sm"
                    className="flex-1 text-xs justify-center"
                  >
                    {d}s
                  </Button>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={status === "queued" || status === "processing" || !prompt.trim()}>
              {status === "processing" ? "Composing…" : status === "queued" ? "Queued…" : <><Music className="w-4 h-4 mr-2" /> Generate Music</>}
            </Button>
          </form>
          {error && (
            <div className="mt-4 p-4 rounded-xl bg-red-900/30 border border-red-900/40 text-sm text-red-300">
              {error}
            </div>
          )}
        </Card>
        <Card>
          <div className="space-y-4">
            <h3 className="font-semibold text-text">Audio Result</h3>
            <div className="bg-surface-lift rounded-xl p-4 border border-border">
              {status === "completed" && resultUrl ? (
                <>
                  <audio controls className="w-full" src={resultUrl} />
                  <Button onClick={handleDownload} className="mt-3 w-full">
                    <Download className="w-4 h-4 mr-2" /> Download Audio
                  </Button>
                </>
              ) : status === "failed" ? (
                <div className="text-text-muted">{error || "Generation failed"}</div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-text-muted animate-pulse-slow">
                  {status === "idle" ? (
                    <>
                      <Music className="w-12 h-12 opacity-50" />
                      <p className="text-sm">No music yet</p>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-8 h-8 animate-spin" />
                      <p className="text-sm">{progress}%</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
