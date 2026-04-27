import { del } from "@vercel/blob";
import { kv } from "@vercel/kv";
import { getVectorIndex } from "./rag";

export async function deleteDocumentById(docId) {
  if (!docId) return { status: "missing" };

  const index = getVectorIndex();
  if (!index) return { status: "no-index" };

  let vectors = [];
  let docs = [];
  let doc = null;

  try {
    vectors = (await kv.get(`doc:${docId}:vectors`)) || [];
    docs = (await kv.get("docs:list")) || [];
    doc = docs.find((d) => d.id === docId) || null;
  } catch {
    // ignore
  }

  if (vectors.length) {
    try {
      await index.delete(vectors);
    } catch {
      // ignore vector delete failures
    }
  }

  if (doc?.blobUrl) {
    try {
      await del(doc.blobUrl);
    } catch {
      // ignore blob delete failures
    }
  }

  try {
    await kv.set("docs:list", docs.filter((d) => d.id !== docId));
    await kv.del(`doc:${docId}:vectors`);
  } catch {
    // ignore
  }

  return { status: "ok" };
}

