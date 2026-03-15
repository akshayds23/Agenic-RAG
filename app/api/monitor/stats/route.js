import { kv } from "@vercel/kv";

export const runtime = "nodejs";

export async function GET() {
  try {
    const state = (await kv.get("metrics:state")) || {};
    const total = state.total_queries || 0;
    const errors = state.total_errors || 0;
    const responseTimes = state.response_times || [];
    const avg = responseTimes.length
      ? responseTimes.reduce((sum, r) => sum + (r.response_time_ms || 0), 0) / responseTimes.length
      : 0;

    return Response.json({
      total_queries: total,
      avg_response_time_ms: avg,
      error_rate: total ? Math.round((errors / total) * 100) : 0,
      unique_sessions: (state.sessions || []).length,
      recent_response_times: responseTimes,
    });
  } catch {
    return Response.json(null, { status: 204 });
  }
}

