import { Index } from "@upstash/vector";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { embedMany } from "ai";

const DEFAULT_CHUNK_SIZE = 900;
const DEFAULT_OVERLAP = 200;

export function chunkText(text, chunkSize = DEFAULT_CHUNK_SIZE, overlap = DEFAULT_OVERLAP) {
  const cleaned = (text || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const chunks = [];
  let start = 0;
  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    chunks.push(cleaned.slice(start, end));
    if (end === cleaned.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

export function getVectorIndex() {
  const url = process.env.UPSTASH_VECTOR_REST_URL;
  const token = process.env.UPSTASH_VECTOR_REST_TOKEN;
  if (!url || !token) return null;
  return new Index({ url, token });
}

export async function embedTextsGemini(texts, apiKey, model) {
  if (!apiKey) throw new Error("Missing Gemini API key");
  if (!texts.length) return [];

  const google = createGoogleGenerativeAI({ apiKey });
  const allEmbeddings = [];
  for (let i = 0; i < texts.length; i += 100) {
    const batch = texts.slice(i, i + 100);
    const { embeddings } = await embedMany({
      model: google.textEmbeddingModel(model || "gemini-embedding-2", {
        outputDimensionality: 768,
      }),
      values: batch,
    });
    allEmbeddings.push(...embeddings);
  }

  return allEmbeddings;
}

