"use client";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";

export const dynamic = "force-dynamic";
import {
  Play,
  Image,
  Film,
  FileText,
  Download,
  PlayCircle,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Image as ImageIcon,
  Bot,
  Mic,
  Music,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Tab =
  | "text-to-video"
  | "image-to-video"
  | "ai-animation"
  | "story-to-video"
  | "script-to-video";

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "text-to-video", label: "Text to Video", icon: Play },
  { id: "image-to-video", label: "Image to Video", icon: Image },
  { id: "ai-animation", label: "AI Animation", icon: Film },
  { id: "story-to-video", label: "Story to Video", icon: FileText },
  { id: "script-to-video", label: "Script to Video", icon: FileText },
];

const STYLES = [
  { label: "Cinematic", value: "cinematic" },
  { label: "Realistic", value: "realistic" },
  { label: "3D Animation", value: "3d-animation" },
  { label: "Cartoon", value: "cartoon" },
  { label: "Anime", value: "anime" },
];

const CAMERA_OPTIONS = [
  { label: "Static", value: "static" },
  { label: "Slow Zoom In", value: "zoom-in" },
  { label: "Slow Zoom Out", value: "zoom-out" },
  { label: "Pan Right", value: "pan-right" },
  { label: "Pan Left", value: "pan-left" },
];

const LIGHTING_OPTIONS = [
  { label: "Natural", value: "natural" },
  { label: "Cinematic", value: "cinematic" },
  { label: "Neon", value: "neon" },
  { label: "Golden Hour", value: "golden-hour" },
  { label: "Studio", value: "studio" },
];

export default function CreatePage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("text-to-video");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setTab(tabParam as Tab);
    }
  }, []);

  // Form state
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [style, setStyle] = useState("cinematic");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [duration, setDuration] = useState(5);
  const [resolution, setResolution] = useState("720p");
  const [fps, setFps] = useState(24);
  const [cameraMovement, setCameraMovement] = useState("static");
  const [lighting, setLighting] = useState("cinematic");
  const [characterConsistency, setCharacterConsistency] = useState(false);
  const [voiceOver, setVoiceOver] = useState(false);
  const [music, setMusic] = useState(false);

  // Generation state
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "queued" | "processing" | "completed" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState("");
  const [error, setError] = useState("");
  const [providers, setProviders] = useState<Record<string, { available: boolean; message: string }>>({});
  const [meta, setMeta] = useState<any>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then((data: any) => {
        const map: Record<string, { available: boolean; message: string }> = {};
        data.providers?.forEach((p: any) => {
          map[p.id] = { available: p.available, message: p.message };
        });
        setProviders(map);
      })
      .catch(() => {});
  }, []);

  const clearJob = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
    setJobId(null);
    setStatus("idle");
    setProgress(0);
    setResultUrl("");
    setError("");
    setMeta(null);
  }, []);

  const pollJob = useCallback((id: string) => {
    setStatus("queued");
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        if (!res.ok) return;
        const data = await res.json();
        const job = data.job;
        setStatus(job.status);
        setProgress(job.progress);
        if (job.status === "completed") {
          setResultUrl(job.resultUrl || "");
          setMeta(job.meta);
          if (pollRef.current) clearInterval(pollRef.current);
          pollRef.current = null;
        } else if (job.status === "failed") {
          setError(job.error || "Generation failed");
          if (pollRef.current) clearInterval(pollRef.current);
          pollRef.current = null;
        }
      } catch {
        // ignore poll errors
      }
    }, 2000);
  }, []);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");

    let body: any = {
      type: tab,
      prompt,
      negativePrompt,
      style,
      aspectRatio,
      duration,
      resolution,
      fps: Number(fps),
      cameraMovement,
      lighting,
      characterConsistency,
      voiceOver,
      music,
      imageUrl: imageUrl || undefined,
    };

    if (tab === "story-to-video" || tab === "script-to-video") {
      body = { ...body, story: prompt, script: prompt };
    }

    try {
      const res = await fetch(
        tab === "story-to-video"
          ? "/api/generate/story"
          : tab === "script-to-video"
            ? "/api/generate/script"
            : "/api/generate/video",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation request failed");
      setJobId(data.jobId);
      pollJob(data.jobId);
    } catch (err: any) {
      setError(err.message || "Failed to start generation");
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setImageUrl(data.url);
    } catch (err: any) {
      setError(err.message || "Image upload failed");
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement("a");
    a.href = resultUrl;
    a.download = `ai-video-${Date.now()}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const isVideoTab = tab === "text-to-video" || tab === "image-to-video" || tab === "ai-animation";
  const disabled = status === "queued" || status === "processing";

  return (
    <Suspense fallback={<div className="animate-pulse min-h-[60vh] flex items-center justify-center"><div className="w-8 h-8 rounded-full border-2 border-border border-t-primary animate-spin" /></div>}>
      <div className="page-transition max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-text tracking-tight">Create Video</h1>
          <p className="text-text-muted">Generate cinematic video with open-source AI models.</p>
        </div>
        <div className="flex gap-2">
          <Badge
            variant={providers.huggingface?.available ? "available" : "unavailable"}
            className="text-xs"
          >
            HF: {providers.huggingface?.available ? "Ready" : "Add HF_TOKEN"}
          </Badge>
          <Badge variant={providers.ollama?.available ? "available" : "unavailable"} className="text-xs">
            Ollama: {providers.ollama?.available ? "Ready" : "Local LLM"}
          </Badge>
          <Badge
            variant={providers.comfyui?.available ? "available" : "unavailable"}
            className="text-xs"
          >
            ComfyUI: {providers.comfyui?.available ? "Ready" : "Local GPU"}
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <div className="glass-card rounded-2xl p-1">
        <div className="flex">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <Button
                key={t.id}
                onClick={() => setTab(t.id)}
                variant={active ? "primary" : "outline"}
                size="sm"
                className={`flex-1 rounded-none border-0 ${active ? "text-white shadow-glow" : ""}`}
              >
                <t.icon className="w-4 h-4 mr-2" /> {t.label}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Form column */}
        <Card className="lg:col-span-1">
          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="space-y-2">
              <span className="label-text">Prompt</span>
              <Textarea
                label=""
                placeholder="A cinematic shot of a futuristic city at night, neon lights, camera slowly pushing in…"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
              />
              {tab === "story-to-video" && (
                <p className="text-xs text-text-muted">
                  Paste a full story; AI splits it into scenes, generates images, narration, music and subtitles.
                </p>
              )}
              {tab === "script-to-video" && (
                <p className="text-xs text-text-muted">
                  Paste a script; each paragraph becomes a scene with narration and subtitles.
                </p>
              )}
            </div>

            {tab !== "story-to-video" && tab !== "script-to-video" && (
              <div className="space-y-2">
                <span className="label-text">Negative Prompt</span>
                <Input
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  placeholder="blurry, low quality, distorted, extra limbs"
                />
              </div>
            )}

            {tab === "image-to-video" && (
              <div className="space-y-2">
                <span className="label-text">Upload Image</span>
                <div className="relative group">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="aspect-video rounded-xl bg-surface-lift border border-border border-dashed flex flex-col items-center justify-center p-4 hover:border-primary/50 transition-colors cursor-pointer">
                    {imagePreview ? (
                      <>
                        <img src={imagePreview} alt="preview" className="max-h-48 rounded-lg" />
                        <p className="mt-2 text-sm text-text-muted">Image attached</p>
                      </>
                    ) : (
                      <>
                        <Image className="w-10 h-10 text-text-muted mb-2" />
                        <p className="text-sm text-text-muted">Click to upload an image to animate</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <span className="label-text">Style</span>
                <div className="flex gap-2">
                  {STYLES.map((s) => (
                    <Button
                      key={s.label}
                      onClick={() => setStyle(s.value)}
                      variant={style === s.value ? "primary" : "outline"}
                      size="sm"
                      className="flex-1 text-xs"
                    >
                      {s.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <span className="label-text">Aspect Ratio</span>
                <div className="flex gap-2">
                  {["16:9", "9:16", "1:1"].map((r) => (
                    <Button
                      key={r}
                      onClick={() => setAspectRatio(r)}
                      variant={aspectRatio === r ? "primary" : "outline"}
                      size="sm"
                      className="flex-1 text-xs px-3"
                    >
                      {r}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-2">
                <span className="label-text">Duration (s)</span>
                <div className="flex gap-1">
                  {[3, 5, 8, 12].map((d) => (
                    <Button
                      key={d}
                      onClick={() => setDuration(d)}
                      variant={duration === d ? "primary" : "outline"}
                      size="sm"
                      className="w-10 text-xs justify-center"
                    >
                      {d}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <span className="label-text">Resolution</span>
                <div className="flex gap-1">
                  {["720p", "1080p"].map((r) => (
                    <Button
                      key={r}
                      onClick={() => setResolution(r)}
                      variant={resolution === r ? "primary" : "outline"}
                      size="sm"
                      className="w-16 text-xs justify-center"
                    >
                      {r}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <span className="label-text">FPS</span>
                <div className="flex gap-1">
                  {[24, 30].map((f) => (
                    <Button
                      key={f}
                      onClick={() => setFps(f)}
                      variant={fps === f ? "primary" : "outline"}
                      size="sm"
                      className="w-10 text-xs justify-center"
                    >
                      {f}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <span className="label-text">Camera</span>
                <div className="flex gap-1">
                  {CAMERA_OPTIONS.slice(0, 3).map((c) => (
                    <Button
                      key={c.label}
                      onClick={() => setCameraMovement(c.value)}
                      variant={cameraMovement === c.value ? "primary" : "outline"}
                      size="sm"
                      className="w-24 text-xs truncate"
                    >
                      {c.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <span className="label-text">Lighting</span>
              <div className="flex gap-2">
                {LIGHTING_OPTIONS.map((l) => (
                  <Button
                    key={l.label}
                    onClick={() => setLighting(l.value)}
                    variant={lighting === l.value ? "primary" : "outline"}
                    size="sm"
                    className="flex-1 text-xs"
                  >
                    {l.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <input
                  id="character-consistency"
                  type="checkbox"
                  checked={characterConsistency}
                  onChange={(e) => setCharacterConsistency(e.target.checked)}
                  className="rounded border-border text-primary bg-surface focus:ring-primary"
                />
                <label htmlFor="character-consistency" className="text-sm text-text-muted">
                  Character consistency
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="voice-over"
                  type="checkbox"
                  checked={voiceOver}
                  onChange={(e) => setVoiceOver(e.target.checked)}
                  className="rounded border-border text-primary bg-surface focus:ring-primary"
                />
                <label htmlFor="voice-over" className="text-sm text-text-muted">
                  AI narration (TTS)
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="bg-music"
                  type="checkbox"
                  checked={music}
                  onChange={(e) => setMusic(e.target.checked)}
                  className="rounded border-border text-primary bg-surface focus:ring-primary"
                />
                <label htmlFor="bg-music" className="text-sm text-text-muted">
                  Background music
                </label>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full py-4"
              disabled={disabled || !prompt.trim()}
            >
              {disabled ? (
                <>
                  <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                  {status === "processing" ? "Generating…" : "Queued"}
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 mr-2" /> Generate Video
                </>
              )}
            </Button>
          </form>

          {error && (
            <div className="mt-4 p-4 rounded-xl bg-red-900/30 border border-red-900/40 text-sm text-red-300">
              <AlertCircle className="w-4 h-4 mr-2" /> {error}
            </div>
          )}
        </Card>

        {/* Preview column */}
        <Card className="lg:col-span-1">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-text">Preview</h3>
              {resultUrl && (
                <Button onClick={handleDownload} variant="outline" size="sm" className="px-3">
                  <Download className="w-4 h-4 mr-2" /> Download MP4
                </Button>
              )}
            </div>

            <div className="aspect-video bg-ink rounded-xl overflow-hidden flex items-center justify-center border border-border mb-1">
              {status === "idle" ? (
                <div className="flex flex-col items-center gap-3 text-text-muted">
                  <PlayCircle className="w-12 h-12 opacity-50" />
                  <p className="text-sm">No video yet — generate your first clip</p>
                </div>
              ) : status === "completed" && resultUrl ? (
                <>
                  <video
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover"
                    src={resultUrl}
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <Button variant="ghost" size="lg" onClick={() => {}} disabled>
                      <PlayCircle className="w-8 h-8" />
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 text-text-muted animate-pulse-slow">
                  <div className="w-8 h-8 rounded-full border-2 border-border border-t-primary border-solid animate-spin" />
                  <p className="text-sm">{status === "processing" ? "Rendering your video…" : "Waiting in queue…"}</p>
                </div>
              )}
            </div>

            {progress > 0 && status !== "completed" && status !== "failed" && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-text-muted mb-1">
                  <span>Generation progress</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-lift overflow-hidden border border-border">
                  <div className="h-full bg-gradient-to-r from-purple-500 to-blue-500 shadow-glow" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {status === "failed" && error && (
              <div className="p-3 rounded-xl bg-red-900/30 border border-red-900/40 text-sm text-red-300">
                <AlertCircle className="w-4 h-4 mr-2" /> {error}
              </div>
            )}

            {meta && resultUrl && (
              <div className="pt-4 border-t border-border grid gap-2 text-xs text-text-muted">
                <div className="flex justify-between"><span>Provider output:</span> <span className="text-text">{String(meta.imageUrl || "").split("/").pop()}</span></div>
                {meta.enhancedPrompt && (
                  <div className="flex justify-between"><span>Enhanced prompt:</span> <span className="text-text truncate max-w-[200px]" title={meta.enhancedPrompt}>{meta.enhancedPrompt}</span></div>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
    </Suspense>
  );
}
