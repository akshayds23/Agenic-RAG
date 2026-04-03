const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export async function sendChat({
  message,
  sessionId,
  history = [],
  groqKey,
  groqModel,
  geminiKey,
  embedModel,
  useRag,
}) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      sessionId,
      history,
      groqKey,
      groqModel,
      geminiKey,
      embedModel,
      useRag,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Chat request failed');
  }
  return res.json();
}

export async function uploadPdf(file, { geminiKey, embedModel, sessionId }) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    headers: {
      'X-Gemini-Key': geminiKey || '',
      'X-Embed-Model': embedModel || '',
      'X-Session-Id': sessionId || '',
    },
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Upload failed');
  }
  return res.json();
}

export async function getDocuments(sessionId) {
  const res = await fetch(`${API_BASE}/documents`, {
    headers: {
      'X-Session-Id': sessionId || '',
    },
  });
  if (!res.ok) throw new Error('Failed to fetch documents');
  return res.json();
}

export async function deleteDocument(filename) {
  const res = await fetch(`${API_BASE}/documents/${encodeURIComponent(filename)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete document');
  return res.json();
}

export async function getDashboardStats() {
  const res = await fetch(`${API_BASE}/monitor/stats`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function getQueryLogs(limit = 50) {
  const res = await fetch(`${API_BASE}/monitor/logs?limit=${limit}`);
  if (!res.ok) throw new Error('Failed to fetch logs');
  return res.json();
}

export async function getHealth() {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

