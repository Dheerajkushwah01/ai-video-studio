import { getProviderStatuses, aggregateCapabilities } from "@/lib/ai/registry";

export const dynamic = "force-dynamic";

export async function GET() {
  const statuses = await getProviderStatuses();
  return Response.json({
    providers: statuses,
    capabilities: aggregateCapabilities(),
    note: "Providers marked unavailable require local GPU/ComfyUI, an Ollama instance, or API tokens (HF_TOKEN, GEMINI_API_KEY) set in .env on the server. No paid API is required for core features.",
  });
}