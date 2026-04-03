import { kv } from "@vercel/kv";
import { embedTextsGemini, getVectorIndex } from "../_utils/rag";
import { cleanupExpiredSessions, touchSession, SESSION_TTL_SECONDS } from "../_utils/session";

export const runtime = "nodejs";
const LOG_LIMIT = 50;

function clampHistory(history, maxItems = 10) {
  if (!Array.isArray(history)) return [];
  return history.slice(-maxItems);
}

function toGroqMessages(history, systemPrompt) {
  const messages = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  clampHistory(history).forEach((m) => {
    messages.push({ role: m.role === "ai" ? "assistant" : "user", content: m.content || "" });
  });
  return messages;
}

async function loadMetrics() {
  try {
    return (await kv.get("metrics:state")) || {
      total_queries: 0,
      total_errors: 0,
      response_times: [],
      logs: [],
      sessions: [],
    };
  } catch {
    return {
      total_queries: 0,
      total_errors: 0,
      response_times: [],
      logs: [],
      sessions: [],
    };
  }
}

async function saveMetrics(state) {
  try {
    await kv.set("metrics:state", state);
  } catch {
    // ignore metrics failures
  }
}

export async function POST(req) {
  const started = Date.now();
  let payload;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ detail: "Invalid JSON payload" }, { status: 400 });
  }

  const message = (payload?.message || "").trim();
  const groqKey = payload?.groqKey || "";
  const groqModel = payload?.groqModel || "openai/gpt-oss-20b";
  const geminiKey = payload?.geminiKey || "";
  const embedModel = payload?.embedModel || "gemini-embedding-2";
  const sessionId = payload?.sessionId || "";
  const useRag = Boolean(payload?.useRag);
  let history = payload?.history || [];

  if (!message) {
    return Response.json({ detail: "Message cannot be empty" }, { status: 400 });
  }
  if (!groqKey) {
    return Response.json({ detail: "Missing Groq API key" }, { status: 401 });
  }

  await cleanupExpiredSessions();

  if (sessionId) {
    try {
      const kvHistory = await kv.get(`session:${sessionId}`);
      if (Array.isArray(kvHistory)) history = kvHistory;
    } catch {
      // Ignore KV read failures
    }
    await touchSession(sessionId);
  }

  let contextText = "";
  let retrieved = [];

  if (useRag && geminiKey) {
    try {
      const index = getVectorIndex();
      if (index) {
        const [queryVector] = await embedTextsGemini([message], geminiKey, embedModel);
        const results = await index.query({
          vector: queryVector,
          topK: 4,
          includeMetadata: true,
        });
        retrieved = Array.isArray(results)
          ? results
          : results?.matches || results?.results || [];
        contextText = retrieved
          .map((r) => r?.metadata?.text)
          .filter(Boolean)
          .join("\n\n");
      }
    } catch {
      // Ignore RAG failures
    }
  }

  const systemPrompt = contextText
    ? "You are an AI Classroom Assistant. Use only the provided context when answering. If the context is insufficient, say so."
    : "You are an AI Classroom Assistant. Answer clearly and concisely.";

  const messages = toGroqMessages(history, systemPrompt);
  messages.push({ role: "user", content: contextText ? `Context:\n${contextText}\n\nQuestion: ${message}` : message });

  let status = "ok";
  let answer = "";

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: groqModel,
        messages,
        temperature: 0.2,
      }),
    });

    if (!groqRes.ok) {
      const err = await groqRes.json().catch(() => ({}));
      status = "error";
      return Response.json({ detail: err.error?.message || "Groq request failed" }, { status: groqRes.status });
    }

    const data = await groqRes.json();
    answer = data?.choices?.[0]?.message?.content || "";
  } catch (error) {
    status = "error";
    return Response.json({ detail: error?.message || "Chat request failed" }, { status: 500 });
  } finally {
    const responseTime = Date.now() - started;
    const metrics = await loadMetrics();
    metrics.total_queries += 1;
    if (status !== "ok") metrics.total_errors += 1;
    metrics.response_times.push({ response_time_ms: responseTime });
    metrics.response_times = metrics.response_times.slice(-LOG_LIMIT);
    metrics.logs.unshift({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      query: message,
      status,
      response_time_ms: responseTime,
      mode: useRag ? "rag" : "chat",
    });
    metrics.logs = metrics.logs.slice(0, LOG_LIMIT);
    if (sessionId && !metrics.sessions.includes(sessionId)) {
      metrics.sessions.push(sessionId);
      metrics.sessions = metrics.sessions.slice(-200);
    }
    await saveMetrics(metrics);
  }

  if (sessionId) {
    const nextHistory = clampHistory([
      ...history,
      { role: "human", content: message },
      { role: "ai", content: answer },
    ]);
    try {
      await kv.set(`session:${sessionId}`, nextHistory, { ex: SESSION_TTL_SECONDS });
    } catch {
      // Ignore KV write failures
    }
  }

  return Response.json({
    answer,
    status: "ok",
    response_time_ms: Date.now() - started,
    citations: retrieved
      .map((r) => ({
        source: r?.metadata?.filename || "document",
        page: r?.metadata?.chunkIndex ?? 0,
        relevance_score: r?.score ?? 0,
      }))
      .filter((c) => c.source),
  });
}

