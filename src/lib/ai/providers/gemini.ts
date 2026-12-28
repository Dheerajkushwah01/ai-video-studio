import {
  AIProvider,
  GenerateTextOptions,
  ProviderCapabilities,
} from "./base";

export class GeminiProvider implements AIProvider {
  id = "gemini";
  name = "Google Gemini (Free Tier)";
  capabilities: ProviderCapabilities = {
    text: true,
    image: false,
    video: false,
    voice: false,
    music: false,
  };

  private apiKey: string | undefined;
  private model: string;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.model = process.env.GEMINI_MODEL || "gemini-1.5-flash";
  }

  requirements(): string[] {
    return [
      "GEMINI_API_KEY environment variable (Google AI Studio free tier)",
      "Rate limits apply on the free tier",
    ];
  }

  async isAvailable(): Promise<boolean> {
    return Boolean(this.apiKey);
  }

  statusMessage(): string {
    return this.apiKey
      ? `Google Gemini ${this.model} (free tier)`
      : "GEMINI_API_KEY not set — optional LLM provider";
  }

  async generateText(opts: GenerateTextOptions): Promise<string> {
    if (!this.apiKey) {
      throw new Error("GEMINI_API_KEY is not set on the server");
    }
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const contents: any[] = [];
    if (opts.system) contents.push({ role: "user", parts: [{ text: `System: ${opts.system}` }] });
    contents.push({ role: "user", parts: [{ text: opts.prompt }] });
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini error: ${res.status} ${await res.text()}`);
    }
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }
}
