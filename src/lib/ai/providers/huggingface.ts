import {
  AIProvider,
  GenerateImageOptions,
  GenerateMusicOptions,
  GenerateTextOptions,
  GenerateVoiceOptions,
  GenerateVideoOptions,
  MediaResult,
  ProviderCapabilities,
} from "./base";

const HF_API = "https://api-inference.huggingface.co/models";

export class HuggingFaceProvider implements AIProvider {
  id = "huggingface";
  name = "Hugging Face Inference API";
  capabilities: ProviderCapabilities = {
    text: true,
    image: true,
    video: false,
    voice: true,
    music: true,
  };

  private token: string | undefined;
  private imageModel: string;
  private voiceModel: string;
  private musicModel: string;

  constructor() {
    this.token = process.env.HF_TOKEN;
    this.imageModel = process.env.HF_IMAGE_MODEL || "stabilityai/stable-diffusion-xl-base-1.0";
    this.voiceModel = process.env.HF_VOICE_MODEL || "facebook/mms-tts-eng";
    this.musicModel = process.env.HF_MUSIC_MODEL || "facebook/musicgen-small";
  }

  requirements(): string[] {
    return [
      "HF_TOKEN environment variable (free Hugging Face account)",
      "Inference API rate limits apply (free tier)",
    ];
  }

  private headers() {
    if (!this.token) throw new Error("HF_TOKEN is not set on the server");
    return { Authorization: `Bearer ${this.token}` };
  }

  async isAvailable(): Promise<boolean> {
    if (!this.token) return false;
    try {
      const res = await fetch(`${HF_API}/${this.imageModel}`, {
        headers: this.headers(),
        signal: AbortSignal.timeout(8000),
      });
      return res.ok || res.status === 401; // reachable; token validity reported per-call
    } catch {
      return false;
    }
  }

  statusMessage(): string {
    return this.token
      ? "Hugging Face Inference API configured (free tier, rate-limited)"
      : "HF_TOKEN not set — set it in .env to enable image, voice and music generation";
  }

  private async postModel(model: string, body: unknown, responseType: "json" | "blob" = "blob") {
    const res = await fetch(`${HF_API}/${model}`, {
      method: "POST",
      headers: { ...this.headers(), "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Hugging Face (${model}): ${res.status} ${text}`);
    }
    if (responseType === "blob") {
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    }
    return res.json();
  }

  async generateImage(opts: GenerateImageOptions): Promise<MediaResult> {
    const body: Record<string, unknown> = {
      inputs: opts.prompt,
    };
    if (opts.negativePrompt) body.negative_prompt = opts.negativePrompt;
    if (opts.width && opts.height) {
      body.parameters = { width: opts.width, height: opts.height };
    }
    const buffer = await this.postModel(this.imageModel, body);
    const url = await saveMedia(buffer, "image", "png");
    return { url, mimeType: "image/png", size: buffer.length };
  }

  async generateVoice(opts: GenerateVoiceOptions): Promise<MediaResult> {
    // MMS-TTS expects raw text as the body.
    const res = await fetch(`${HF_API}/${this.voiceModel}`, {
      method: "POST",
      headers: { ...this.headers(), "Content-Type": "audio/wav" },
      body: opts.text,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Hugging Face TTS: ${res.status} ${text}`);
    }
    const ab = await res.arrayBuffer();
    const buffer = Buffer.from(ab);
    const url = await saveMedia(buffer, "audio", "wav");
    return { url, mimeType: "audio/wav", size: buffer.length };
  }

  async generateMusic(opts: GenerateMusicOptions): Promise<MediaResult> {
    const buffer = await this.postModel(this.musicModel, {
      inputs: opts.prompt,
      parameters: { duration: opts.duration ?? 30 },
    });
    const url = await saveMedia(buffer, "audio", "flac");
    return { url, mimeType: "audio/flac", size: buffer.length };
  }

  async generateVideo(_opts: GenerateVideoOptions): Promise<MediaResult> {
    throw new Error(
      "Hugging Face Inference API does not offer a free text-to-video endpoint. Use the ComfyUI provider (local GPU) or enable local video assembly from generated images."
    );
  }

  async generateText(_opts: GenerateTextOptions): Promise<string> {
    throw new Error(
      "Hugging Face text generation is not wired in this provider — use Ollama or Gemini."
    );
  }
}

async function saveMedia(buffer: Buffer, kind: "image" | "audio", ext: string) {
  const { saveBuffer } = await import("../../storage");
  const { url } = saveBuffer(buffer, `hf-${kind}-${Date.now()}.${ext}`);
  return url;
}
