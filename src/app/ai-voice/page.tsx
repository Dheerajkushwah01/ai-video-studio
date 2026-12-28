"use client";

import { useState } from "react";
import { Mic, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const VOICES = ["eng", "fra", "deu", "spa"];

export default function AIVoicePage() {
  const [text, setText] = useState("");
  const [voice, setVoice] = useState("eng");
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "queued" | "processing" | "completed" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState("");
  const [error, setError] = useState("");

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/generate/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "voice", text, voice }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Voice generation failed");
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
    a.download = `ai-voice-${Date.now()}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="page-transition max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-text tracking-tight">AI Voice Generator</h1>
          <p className="text-text-muted">Text-to-speech narration for your videos (Piper / Kokoro / Hugging Face TTS).</p>
        </div>
        <Badge variant="neutral" className="text-xs">
          Provider: Hugging Face TTS (free tier) • Local: Piper, Kokoro
        </Badge>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <Card>
          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="space-y-2">
              <span className="label-text">Text to Narrate</span>
              <Textarea
                placeholder="Once upon a time, in a distant galaxy…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={6}
              />
            </div>
            <div className="space-y-2">
              <span className="label-text">Voice / Language</span>
              <div className="flex gap-2">
                {VOICES.map((v) => (
                  <Button
                    key={v}
                    onClick={() => setVoice(v)}
                    variant={voice === v ? "primary" : "outline"}
                    size="sm"
                    className="flex-1 text-xs"
                  >
                    {v.toUpperCase()}
                  </Button>
                ))}
              </div>
              <p className="text-[0.75rem] text-text-muted">
                Note: free TTS providers currently support English best; other codes depend on the model.
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={status === "queued" || status === "processing" || !text.trim()}>
              {status === "processing" ? "Synthesizing…" : status === "queued" ? "Queued…" : <><Mic className="w-4 h-4 mr-2" /> Generate Voice</>}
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
                    <Download className="w-4 h-4 mr-2" /> Download WAV
                  </Button>
                </>
              ) : status === "failed" ? (
                <div className="text-text-muted">{error || "Generation failed"}</div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-text-muted animate-pulse-slow">
                  {status === "idle" ? (
                    <>
                      <Mic className="w-12 h-12 opacity-50" />
                      <p className="text-sm">No audio yet</p>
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
