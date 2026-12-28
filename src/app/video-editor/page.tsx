"use client";

import { useState } from "react";
import { Scissors, Download, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function VideoEditorPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [action, setAction] = useState<"trim" | "merge">("trim");
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "queued" | "processing" | "completed" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState("");
  const [error, setError] = useState("");

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFiles(Array.from(e.target.files || []));
  };

  const handleProcess = async () => {
    setError("");
    if (action === "trim" && files.length < 1) {
      setError("Upload at least one video to trim");
      return;
    }
    if (action === "merge" && files.length < 2) {
      setError("Upload at least two videos to merge");
      return;
    }

    try {
      // Upload every file first, collect the served URLs.
      const urls: string[] = [];
      for (const f of files) {
        const fd = new FormData();
        fd.append("file", f);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        urls.push(data.url);
      }

      const procRes = await fetch("/api/video/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          inputUrl: urls[0],
          inputUrls: urls,
          startSec,
          endSec,
        }),
      });
      const procData = await procRes.json();
      if (!procRes.ok) throw new Error(procData.error || "Processing failed");
      setJobId(procData.jobId);
      setStatus("queued");
      pollJob(procData.jobId);
    } catch (err: any) {
      setError(err.message || "Processing failed");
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
          setError(data.job.error || "Processing failed");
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
    a.download = `edited-video-${Date.now()}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="page-transition max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-text tracking-tight">Video Editor</h1>
          <p className="text-text-muted">Trim, merge and export videos locally with FFmpeg.</p>
        </div>
        <Badge variant="neutral" className="text-xs">
          Local processing: ffmpeg.wasm (no upload to third parties)
        </Badge>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <Card>
          <div className="space-y-5">
            <div className="space-y-2">
              <span className="label-text">Action</span>
              <div className="flex gap-2">
                <Button
                  onClick={() => setAction("trim")}
                  variant={action === "trim" ? "primary" : "outline"}
                  size="sm"
                  className="flex-1 text-xs"
                >
                  Trim
                </Button>
                <Button
                  onClick={() => setAction("merge")}
                  variant={action === "merge" ? "primary" : "outline"}
                  size="sm"
                  className="flex-1 text-xs"
                >
                  Merge
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <span className="label-text">Upload Video(s)</span>
              <div className="border-2 border-border border-dashed rounded-xl p-6 flex flex-col items-center gap-2 hover:border-primary/50 transition-colors cursor-pointer">
                <Upload className="w-8 h-8 text-text-muted" />
                <p className="text-sm text-text-muted">
                  {action === "trim" ? "Upload a video" : "Upload two or more videos"}
                </p>
                <input
                  type="file"
                  accept="video/*"
                  multiple={action === "merge"}
                  onChange={handleFiles}
                  className="hidden"
                />
              </div>
              {files.length > 0 && (
                <p className="text-xs text-success">{files.length} file(s) selected</p>
              )}
            </div>
            {action === "trim" && (
              <div className="space-y-2">
                <span className="label-text">Trim Range (seconds)</span>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    type="number"
                    label="Start"
                    value={startSec}
                    onChange={(e) => setStartSec(Number(e.target.value || 0))}
                  />
                  <Input
                    type="number"
                    label="End"
                    value={endSec}
                    onChange={(e) => setEndSec(Number(e.target.value || 10))}
                  />
                </div>
              </div>
            )}
            <Button
              onClick={handleProcess}
              className="w-full"
              disabled={status === "queued" || status === "processing" || files.length === 0}
            >
              {status === "processing" ? "Processing…" : status === "queued" ? "Queued…" : <><Scissors className="w-4 h-4 mr-2" /> Process Video</>}
            </Button>
          </div>
          {error && (
            <div className="mt-4 p-4 rounded-xl bg-red-900/30 border border-red-900/40 text-sm text-red-300">
              {error}
            </div>
          )}
        </Card>
        <Card>
          <div className="space-y-4">
            <h3 className="font-semibold text-text">Result</h3>
            <div className="bg-ink rounded-xl overflow-hidden flex items-center justify-center border border-border aspect-video">
              {status === "completed" && resultUrl ? (
                <>
                  <video controls className="w-full h-full object-cover" src={resultUrl} />
                  <Button onClick={handleDownload} className="absolute bottom-3 right-3 z-20">
                    <Download className="w-4 h-4 mr-2" /> Download MP4
                  </Button>
                </>
              ) : status === "failed" ? (
                <div className="text-text-muted">{error || "Processing failed"}</div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-text-muted animate-pulse-slow">
                  {status === "idle" ? (
                    <>
                      <Scissors className="w-12 h-12 opacity-50" />
                      <p className="text-sm">No result yet</p>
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
