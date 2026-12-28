export interface ProviderCapabilities {
  text: boolean;
  image: boolean;
  video: boolean;
  voice: boolean;
  music: boolean;
}

export interface GenerateTextOptions {
  prompt: string;
  system?: string;
  model?: string;
}

export interface GenerateImageOptions {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  model?: string;
}

export interface GenerateVideoOptions {
  prompt: string;
  imageUrl?: string;
  negativePrompt?: string;
  duration?: number;
  width?: number;
  height?: number;
  fps?: number;
  model?: string;
}

export interface GenerateVoiceOptions {
  text: string;
  voice?: string;
  model?: string;
}

export interface GenerateMusicOptions {
  prompt: string;
  duration?: number;
  model?: string;
}

export interface MediaResult {
  url: string;
  mimeType: string;
  size?: number;
}

export interface ProviderStatus {
  id: string;
  name: string;
  available: boolean;
  message: string;
  capabilities: ProviderCapabilities;
  requirements?: string[];
}

export interface AIProvider {
  id: string;
  name: string;
  capabilities: ProviderCapabilities;
  isAvailable(): Promise<boolean>;
  statusMessage(): string;
  requirements(): string[];
  generateText?: (opts: GenerateTextOptions) => Promise<string>;
  generateImage?: (opts: GenerateImageOptions) => Promise<MediaResult>;
  generateVideo?: (opts: GenerateVideoOptions) => Promise<MediaResult>;
  generateVoice?: (opts: GenerateVoiceOptions) => Promise<MediaResult>;
  generateMusic?: (opts: GenerateMusicOptions) => Promise<MediaResult>;
}
