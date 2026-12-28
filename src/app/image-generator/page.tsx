"use client";

import { useState } from "react";
import { Image, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ImageGeneratorPage() {
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "queued" | "processing" | "completed" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState("");
  const [error, setError] = useState("");

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/generate/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "image", prompt, negativePrompt, aspectRatio }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Image generation failed");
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
    a.download = `ai-image-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="page-transition max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-text tracking-tight">Image Generator</h1>
          <p className="text-text-muted">Create images with Stable Diffusion / FLUX via Hugging Face or local ComfyUI.</p>
        </div>
        <div className="flex gap-2">
          <Badge variant="neutral" className="text-xs">
            Provider: Hugging Face Inference API (free tier)
          </Badge>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <Card>
          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="space-y-2">
              <span className="label-text">Prompt</span>
              <Textarea
                placeholder="A cinematic portrait of an astronaut in a neon-lit street, highly detailed, 8k"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <span className="label-text">Negative Prompt</span>
              <Input
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="blurry, low quality, distorted"
              />
            </div>
            <div className="space-y-2">
              <span className="label-text">Aspect Ratio</span>
              <div className="flex gap-2">
                {["1:1", "16:9", "9:16"].map((r) => (
                  <Button
                    key={r}
                    onClick={() => setAspectRatio(r)}
                    variant={aspectRatio === r ? "primary" : "outline"}
                    size="sm"
                    className="flex-1 text-xs"
                  >
                    {r}
                  </Button>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={status === "queued" || status === "processing" || !prompt.trim()}>
              {status === "processing" ? "Generating…" : status === "queued" ? "Queued…" : <><Image className="w-4 h-4 mr-2" /> Generate Image</>}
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
            <h3 className="font-semibold text-text">Result</h3>
            <div className="aspect-square bg-ink rounded-xl overflow-hidden flex items-center justify-center border border-border">
              {status === "completed" && resultUrl ? (
                <>
                  <img src={resultUrl} alt="generated" className="w-full h-full object-cover" />
                  <Button onClick={handleDownload} className="absolute bottom-3 right-3 z-20">
                    <Download className="w-4 h-4 mr-2" /> Download
                  </Button>
                </>
              ) : status === "failed" ? (
                <div className="text-text-muted">{error || "Generation failed"}</div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-text-muted animate-pulse-slow">
                  {status === "idle" ? (
                    <>
                      <Image className="w-12 h-12 opacity-50" />
                      <p className="text-sm">No image yet</p>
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
