import { kv } from "@vercel/kv";
import { deleteDocumentById } from "./docStore";

export const SESSION_TTL_SECONDS = 900;
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
const SESSIONS_LIST_KEY = "sessions:list";

export async function touchSession(sessionId) {
  if (!sessionId) return null;

  const now = Date.now();
  let meta = { lastSeen: now, docs: [] };

  try {
    const existing = await kv.get(`session:${sessionId}:meta`);
    if (existing && typeof existing === "object") {
      meta = { ...meta, ...existing, lastSeen: now };
    }
  } catch {
    // ignore
  }

  try {
    await kv.set(`session:${sessionId}:meta`, meta, { ex: SESSION_TTL_SECONDS });
  } catch {
    // ignore
  }

  try {
    const list = (await kv.get(SESSIONS_LIST_KEY)) || [];
    const next = list.filter((s) => s.id !== sessionId);
    next.unshift({ id: sessionId, lastSeen: now });
    await kv.set(SESSIONS_LIST_KEY, next.slice(0, 300));
  } catch {
    // ignore
  }

  return meta;
}

export async function addDocToSession(sessionId, docId) {
  if (!sessionId || !docId) return;
  const meta = (await touchSession(sessionId)) || { lastSeen: Date.now(), docs: [] };
  const nextDocs = Array.from(new Set([...(meta.docs || []), docId]));
  try {
    await kv.set(
      `session:${sessionId}:meta`,
      { ...meta, docs: nextDocs, lastSeen: Date.now() },
      { ex: SESSION_TTL_SECONDS }
    );
  } catch {
    // ignore
  }
}

export async function getSessionDocs(sessionId) {
  if (!sessionId) return [];
  try {
    const meta = await kv.get(`session:${sessionId}:meta`);
    if (meta && Array.isArray(meta.docs)) return meta.docs;
  } catch {
    // ignore
  }
  return [];
}

export async function cleanupExpiredSessions() {
  let list = [];
  try {
    list = (await kv.get(SESSIONS_LIST_KEY)) || [];
  } catch {
    return;
  }

  const now = Date.now();
  const keep = [];

  for (const session of list) {
    if (!session?.id || !session?.lastSeen) continue;
    if (now - session.lastSeen <= SESSION_TTL_MS) {
      keep.push(session);
      continue;
    }

    const docs = await getSessionDocs(session.id);
    for (const docId of docs) {
      await deleteDocumentById(docId);
    }
    try {
      await kv.del(`session:${session.id}`);
      await kv.del(`session:${session.id}:meta`);
    } catch {
      // ignore
    }
  }

  try {
    await kv.set(SESSIONS_LIST_KEY, keep.slice(0, 300));
  } catch {
    // ignore
  }
}

