import { kv } from "@vercel/kv";
import { getVectorIndex } from "../_utils/rag";

export const runtime = "nodejs";

export async function GET() {
  let kvOk = true;
  try {
    await kv.set("health:ping", Date.now(), { ex: 60 });
  } catch {
    kvOk = false;
  }

  const vectorOk = Boolean(getVectorIndex());

  return Response.json({
    status: "ok",
    kv: kvOk,
    vector: vectorOk,
  });
}

