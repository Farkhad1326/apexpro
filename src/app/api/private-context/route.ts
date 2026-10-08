import { currentActor } from "@/server/auth/runtime";
import { matchesRenderContext } from "@/server/auth/render-context";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const headers = { "cache-control": "private, no-store" };
  try {
    const proof = await request.text();
    const actor = await currentActor(request.headers);
    return new Response(null, {
      status: matchesRenderContext(proof, actor) ? 204 : 409,
      headers,
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
