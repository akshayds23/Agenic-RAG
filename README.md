# AI Classroom Assistant (Vercel RAG)

This is a Vercel-first, single-folder Next.js app that provides:

- Groq chat (model: `openai/gpt-oss-20b` by default)
- Gemini embeddings for RAG
- PDF upload, chunking, and indexing using Upstash Vector
- Short-lived session memory and monitoring with Vercel KV

## Local Development

Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Required Vercel Environment Variables

These are required on Vercel (and optional locally if you want to test uploads/search):

- `BLOB_READ_WRITE_TOKEN`
- `UPSTASH_VECTOR_REST_URL`
- `UPSTASH_VECTOR_REST_TOKEN`
- `KV_REST_API_URL`
- `KV_REST_API_TOKEN`

Groq and Gemini API keys are entered in the UI and stored in browser localStorage.

## Deploy on Vercel

Deploy the repo root as a Next.js app, add the env vars above, then open Settings in the UI to add:

- Groq API key (chat)
- Gemini API key (embeddings)

## Notes

- Uploads are public by default in Vercel Blob.
- Session memory expires after ~1 hour.

