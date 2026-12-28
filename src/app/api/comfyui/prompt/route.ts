import { requireAuth, getCurrentUser } from "@/lib/auth";
import { getProvider } from "@/lib/ai/registry";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  const user = await getCurrentUser(req.headers);
  requireAuth(user);

  try {
    const comfyui = getProvider("comfyui");
    if (!comfyui) {
      return Response.json({ error: "ComfyUI provider not configured" }, { status: 404 });
    }
    const available = await comfyui.isAvailable();
    if (!available) {
      return Response.json(
        {
          error: "ComfyUI is not reachable. Start ComfyUI locally and set COMFYUI_URL in .env.",
          requirements: comfyui.requirements(),
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const workflow = body.workflow;
    if (!workflow) {
      return Response.json({ error: "workflow JSON is required" }, { status: 400 });
    }

    const { prompt_id } = await fetch(`${(comfyui as any).baseUrl}/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: workflow }),
    }).then((r) => r.json());

    return Response.json({ promptId: prompt_id });
  } catch (err: any) {
    return Response.json({ error: err.message || "ComfyUI request failed" }, { status: 500 });
  }
}