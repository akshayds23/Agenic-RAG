import { kv } from "@vercel/kv";

export const runtime = "nodejs";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const limit = Number(searchParams.get("limit") || "50");
  try {
    const state = (await kv.get("metrics:state")) || {};
    const logs = (state.logs || []).slice(0, Math.max(1, Math.min(limit, 100)));
    return Response.json({ logs });
  } catch {
    return Response.json({ logs: [] });
  }
}

