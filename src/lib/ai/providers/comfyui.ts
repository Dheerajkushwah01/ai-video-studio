import {
  AIProvider,
  GenerateImageOptions,
  GenerateVideoOptions,
  MediaResult,
  ProviderCapabilities,
} from "./base";

export class ComfyUIProvider implements AIProvider {
  id = "comfyui";
  name = "ComfyUI (Local GPU)";
  capabilities: ProviderCapabilities = {
    text: false,
    image: true,
    video: true,
    voice: false,
    music: false,
  };

  private baseUrl: string;

  constructor() {
    this.baseUrl = (process.env.COMFYUI_URL || "http://localhost:8188").replace(/\/$/, "");
  }

  requirements(): string[] {
    return [
      "ComfyUI running locally with GPU (https://github.com/comfyanonymous/ComfyUI)",
      "Stable Video Diffusion / AnimateDiff / Wan checkpoints installed",
      `COMFYUI_URL env var (current: ${this.baseUrl})`,
    ];
  }

  async isAvailable(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/system_stats`, {
        signal: AbortSignal.timeout(3000),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  statusMessage(): string {
    return `ComfyUI at ${this.baseUrl} — requires local GPU and model checkpoints`;
  }

  private async postJson(path: string, body: unknown) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`ComfyUI error: ${res.status} ${await res.text()}`);
    return res.json();
  }

  async generateImage(opts: GenerateImageOptions): Promise<MediaResult> {
    throw new Error(
      "ComfyUI image generation requires a custom workflow. Use the raw workflow endpoint (POST /api/comfyui/prompt) with your exported ComfyUI workflow JSON."
    );
  }

  async generateVideo(opts: GenerateVideoOptions): Promise<MediaResult> {
    throw new Error(
      "ComfyUI video generation requires a custom SVD/AnimateDiff workflow. Use POST /api/comfyui/prompt with your exported workflow JSON."
    );
  }
}
