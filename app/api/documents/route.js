import { kv } from "@vercel/kv";
import { getSessionDocs } from "../_utils/session";

export const runtime = "nodejs";

export async function GET(req) {
  const sessionId = req.headers.get("x-session-id") || "";
  try {
    const docs = (await kv.get("docs:list")) || [];
    if (!sessionId) {
      return Response.json({ documents: docs, total: docs.length });
    }

    const sessionDocs = await getSessionDocs(sessionId);
    const filtered = docs.filter((d) => sessionDocs.includes(d.id));
    return Response.json({ documents: filtered, total: filtered.length });
  } catch {
    return Response.json({ documents: [], total: 0 });
  }
}

