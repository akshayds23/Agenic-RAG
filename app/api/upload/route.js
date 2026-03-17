import { put } from "@vercel/blob";
import pdf from "pdf-parse";
import { kv } from "@vercel/kv";
import { chunkText, embedTextsGemini, getVectorIndex } from "../_utils/rag";
import { addDocToSession, cleanupExpiredSessions, touchSession } from "../_utils/session";

export const runtime = "nodejs";

export async function POST(req) {
  const geminiKey = req.headers.get("x-gemini-key") || "";
  const embedModel = req.headers.get("x-embed-model") || "gemini-embedding-2";
  const sessionId = req.headers.get("x-session-id") || "";

  if (!geminiKey) {
    return Response.json({ detail: "Missing Gemini API key" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!file) {
    return Response.json({ detail: "Missing file" }, { status: 400 });
  }

  const filename = typeof file.name === "string" ? file.name : "document.pdf";
  if (!filename.toLowerCase().endsWith(".pdf")) {
    return Response.json({ detail: "Only PDF files are supported" }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  if (arrayBuffer.byteLength > 20 * 1024 * 1024) {
    return Response.json({ detail: "File size exceeds 20MB limit" }, { status: 400 });
  }

  await cleanupExpiredSessions();
  if (sessionId) await touchSession(sessionId);

  const docId = crypto.randomUUID();
  const blob = await put(`uploads/${docId}/${filename}`, arrayBuffer, {
    access: "public",
    contentType: "application/pdf",
  });

  const parsed = await pdf(Buffer.from(arrayBuffer));
  const chunks = chunkText(parsed.text || "");
  if (!chunks.length) {
    return Response.json({ detail: "No text found in PDF" }, { status: 422 });
  }

  const vectors = await embedTextsGemini(chunks, geminiKey, embedModel);
  const index = getVectorIndex();
  if (!index) {
    return Response.json({ detail: "Vector index not configured" }, { status: 500 });
  }

  const vectorIds = chunks.map((_, i) => `${docId}:${i}`);
  const payload = chunks.map((text, i) => ({
    id: vectorIds[i],
    vector: vectors[i],
    metadata: {
      docId,
      chunkIndex: i,
      filename,
      text,
      blobUrl: blob.url,
    },
  }));

  await index.upsert(payload);

  const docRecord = {
    id: docId,
    filename,
    chunks: chunks.length,
    blobUrl: blob.url,
    createdAt: new Date().toISOString(),
  };

  try {
    const docs = (await kv.get("docs:list")) || [];
    docs.unshift({ ...docRecord, sessionId: sessionId || null });
    await kv.set("docs:list", docs.slice(0, 100));
    await kv.set(`doc:${docId}:vectors`, vectorIds);
  } catch {
    // Ignore KV write failures
  }

  if (sessionId) {
    await addDocToSession(sessionId, docId);
  }

  return Response.json({
    id: docId,
    filename,
    chunks_created: chunks.length,
  });
}

