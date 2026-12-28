import { AIProvider, GenerateTextOptions, ProviderCapabilities } from "./base";

export class OllamaProvider implements AIProvider {
  id = "ollama";
  name = "Ollama (Local LLM)";
  capabilities: ProviderCapabilities = {
    text: true,
    image: false,
    video: false,
    voice: false,
    music: false,
  };

  private baseUrl: string;
  private model: string;

  constructor() {
    this.baseUrl = (process.env.OLLAMA_URL || "http://localhost:11434").replace(/\/$/, "");
    this.model = process.env.OLLAMA_MODEL || "llama3";
  }

  requirements(): string[] {
    return [
      "Ollama running locally (https://ollama.com)",
      `Model pulled: ollama pull ${this.model}`,
    ];
  }

  async isAvailable(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(3000) });
      return res.ok;
    } catch {
      return false;
    }
  }

  statusMessage(): string {
    return `Ollama at ${this.baseUrl} (model: ${this.model})`;
  }

  async generateText(opts: GenerateTextOptions): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: opts.model || this.model,
        prompt: opts.prompt,
        system: opts.system,
        stream: false,
        options: { temperature: 0.7 },
      }),
    });
    if (!res.ok) {
      throw new Error(`Ollama error: ${res.status} ${await res.text()}`);
    }
    const data = (await res.json()) as { response?: string };
    return data.response || "";
  }
}
