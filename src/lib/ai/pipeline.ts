import {
  firstAvailable,
  textProviders,
  imageProviders,
  voiceProviders,
  musicProviders,
} from "./registry";
import type {
  GenerateImageOptions,
  GenerateVoiceOptions,
  GenerateMusicOptions,
} from "./providers/base";

export const ASPECT_SIZES: Record<string, { width: number; height: number }> = {
  "16:9": { width: 1280, height: 720 },
  "9:16": { width: 720, height: 1280 },
  "1:1": { width: 1024, height: 1024 },
  "4:3": { width: 1024, height: 768 },
  "3:4": { width: 768, height: 1024 },
  "21:9": { width: 1344, height: 576 },
};

/** Enhance a user prompt with a local LLM when available; otherwise pass through. */
export async function enhancePrompt(prompt: string): Promise<string> {
  const provider = await firstAvailable(textProviders(), "generateText");
  if (!provider) return prompt;
  try {
    const out = await provider.generateText!({
      prompt:
        'Rewrite the following into a detailed cinematic AI video generation prompt. ' +
        "Describe visual style, lighting, camera movement, mood and composition. " +
        "Max 150 words. Output only the prompt, no extra commentary.\n\nPrompt: " +
        `"${prompt}"`,
    });
    return (out || "").trim() || prompt;
  } catch {
    return prompt;
  }
}

/** Split a story into scenes using an LLM. Returns { scenes: [...] } or throws with a clear message. */
export async function storyboardStory(story: string) {
  const provider = await firstAvailable(textProviders(), "generateText");
  if (!provider) {
    throw new Error(
      "No text-generation provider available. Start Ollama (ollama serve + ollama pull llama3) or set GEMINI_API_KEY to enable Story-to-Video."
    );
  }
  const text = await provider.generateText!({
    prompt:
      "Divide this story into 6-10 video scenes. Return a JSON array only, where each item has: " +
      "{title, description, imagePrompt, narration}. " +
      "imagePrompt is a visual description for image generation. narration is one sentence spoken aloud. " +
      `Story:\n"${story}"`,
  });
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1) {
    throw new Error("The language model did not return a valid scene list");
  }
  const scenes = JSON.parse(text.slice(start, end + 1));
  if (!Array.isArray(scenes) || scenes.length === 0) {
    throw new Error("The language model returned an empty scene list");
  }
  return scenes;
}

export async function generateImageFallback(opts: GenerateImageOptions) {
  const provider = await firstAvailable(imageProviders(), "generateImage");
  if (!provider) {
    throw new Error(
      "No image generation provider available. Set HF_TOKEN for Hugging Face (Stable Diffusion/FLUX) or connect ComfyUI at COMFYUI_URL."
    );
  }
  return provider.generateImage!(opts);
}

export async function generateVoiceFallback(opts: GenerateVoiceOptions) {
  const provider = await firstAvailable(voiceProviders(), "generateVoice");
  if (!provider) {
    throw new Error(
      "No voice generation provider available. Set HF_TOKEN for Hugging Face TTS, or run Piper/Kokoro TTS locally."
    );
  }
  return provider.generateVoice!(opts);
}

export async function generateMusicFallback(opts: GenerateMusicOptions) {
  const provider = await firstAvailable(musicProviders(), "generateMusic");
  if (!provider) {
    throw new Error(
      "No music generation provider available. Set HF_TOKEN for Hugging Face MusicGen."
    );
  }
  return provider.generateMusic!(opts);
}

/** Convert seconds to SRT timestamp. */
export function srtTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

export function buildSrt(scenes: { start: number; end: number; text: string }[]): string {
  return scenes
    .map(
      (scene, i) =>
        `${i + 1}\n${srtTime(scene.start)} --> ${srtTime(scene.end)}\n${scene.text}\n`
    )
    .join("\n");
}
