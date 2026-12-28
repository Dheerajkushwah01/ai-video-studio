import {
  AIProvider,
  ProviderStatus,
  ProviderCapabilities,
} from "./providers/base";
import { OllamaProvider } from "./providers/ollama";
import { HuggingFaceProvider } from "./providers/huggingface";
import { GeminiProvider } from "./providers/gemini";
import { ComfyUIProvider } from "./providers/comfyui";

const providers: AIProvider[] = [
  new OllamaProvider(),
  new HuggingFaceProvider(),
  new GeminiProvider(),
  new ComfyUIProvider(),
];

export function getProviders(): AIProvider[] {
  return providers;
}

export function getProvider(id: string): AIProvider | undefined {
  return providers.find((p) => p.id === id);
}

export async function getProviderStatuses(): Promise<ProviderStatus[]> {
  const statuses: ProviderStatus[] = [];
  await Promise.all(
    providers.map(async (p) => {
      let available = false;
      let message = p.statusMessage();
      try {
        available = await p.isAvailable();
      } catch {
        available = false;
      }
      statuses.push({
        id: p.id,
        name: p.name,
        available,
        message,
        capabilities: p.capabilities,
        requirements: p.requirements(),
      });
    })
  );
  return statuses;
}

export function textProviders(): AIProvider[] {
  return providers.filter((p) => p.capabilities.text && p.generateText);
}

export function imageProviders(): AIProvider[] {
  return providers.filter((p) => p.capabilities.image && p.generateImage);
}

export function videoProviders(): AIProvider[] {
  return providers.filter((p) => p.capabilities.video && p.generateVideo);
}

export function voiceProviders(): AIProvider[] {
  return providers.filter((p) => p.capabilities.voice && p.generateVoice);
}

export function musicProviders(): AIProvider[] {
  return providers.filter((p) => p.capabilities.music && p.generateMusic);
}

export async function firstAvailable<T extends keyof AIProvider>(
  providersList: AIProvider[],
  capability: T
): Promise<AIProvider & { [K in T]: AIProvider[T] } | null> {
  for (const p of providersList) {
    if (!(capability in p) || !p[capability]) continue;
    if (await p.isAvailable()) return p as any;
  }
  return null;
}

export function aggregateCapabilities(): ProviderCapabilities {
  return providers.reduce<ProviderCapabilities>(
    (acc, p) => ({
      text: acc.text || p.capabilities.text,
      image: acc.image || p.capabilities.image,
      video: acc.video || p.capabilities.video,
      voice: acc.voice || p.capabilities.voice,
      music: acc.music || p.capabilities.music,
    }),
    { text: false, image: false, video: false, voice: false, music: false }
  );
}
