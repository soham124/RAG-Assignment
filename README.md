```
==============================================================================
   RAG // STATION                                              v0.1
==============================================================================
   a retrieval-augmented dialogue terminal for documents
   go · gemini · qdrant · sqlite · next.js
==============================================================================
```

Drop a PDF, text, or markdown file into the archive. The station chunks it,
embeds it, stores the vectors in Qdrant, and lets you ask questions in plain
English. Answers cite the passages they were drawn from.

This is a Google NotebookLM-style RAG application, written in Go on the
backend and Next.js 16 on the frontend.

---

## Live deployment

| Surface  | URL                                                  |
|----------|------------------------------------------------------|
| Frontend | hosted on Vercel — see your Vercel dashboard         |
| Backend  | https://rag-assignment-xiqg.onrender.com             |
| Source   | https://github.com/dibyo10/RAG_Assignment            |

The backend runs on Render's free tier. The first request after a quiet spell
takes ~60 seconds to wake the dyno — the frontend shows a banner about this.

---

## Why Go?

Most RAG implementations reach for Python. Go is an unusual choice; it was
worth it in three specific places in this pipeline.

**1. Parallel embedding without the GIL.**
A 100-page PDF produces ~300 chunks. Each chunk is an embedding API call.
`internal/embedder/pool.go` fans 8 goroutines across CPU cores and saturates
Gemini's embedding endpoint with real concurrency — no GIL, no async runtime.
A 300-chunk document that takes ~30s sequentially finishes in ~4s.

**2. Detached background work as a one-liner.**
When you upload a file, the handler writes the row, returns `202 Accepted`,
and fires `go pipeline.Run(...)`. No Celery, no Redis, no separate worker.
The HTTP request never blocks on indexing.

**3. One static binary.**
The whole backend — HTTP, SQLite, Qdrant gRPC, Gemini client — compiles to a
single ~15 MB binary. Render's free tier likes that. Cold starts are fast
(once the dyno is up).

What we gave up: LangChain's ecosystem. We reimplemented the parts we needed.
`RecursiveCharacterTextSplitter` lives in `chunker/chunker.go` in ~60 lines.

---

## Stack

| Layer        | Technology                                         |
|--------------|----------------------------------------------------|
| Backend      | Go 1.25, Gin, gRPC                                 |
| Embedding    | Gemini `gemini-embedding-2` (3072-dim)             |
| LLM          | Gemini `gemini-3.1-pro-preview`                    |
| Vector DB    | Qdrant (TLS + gRPC, Qdrant Cloud in production)    |
| Metadata DB  | SQLite (WAL mode)                                  |
| Frontend     | Next.js 16 · TypeScript · Tailwind 4 · Recharts    |
| PDF parsing  | `poppler-utils` (`pdftotext`)                      |

---

## Pipeline

```
                upload                    query
                  │                         │
                  ▼                         ▼
            ┌──────────┐              ┌──────────┐
            │  parse   │              │  embed   │
            └────┬─────┘              └────┬─────┘
                 ▼                         ▼
            ┌──────────┐              ┌──────────┐
            │  chunk   │              │  qdrant  │ ── topK chunks
            └────┬─────┘              │  search  │
                 ▼                    └────┬─────┘
            ┌──────────┐                   ▼
            │  embed   │              ┌──────────┐
            │  (pool)  │              │   llm    │ ── grounded answer
            └────┬─────┘              │ generate │
                 ▼                    └──────────┘
            ┌──────────┐
            │  qdrant  │
            │  upsert  │
            └──────────┘
```

Ingestion is asynchronous. Retrieval and generation are synchronous and
report a per-query latency in the UI.

---

## Local development

### Prereqs
- Go 1.25+
- Node 20+
- Docker (for local Qdrant)
- A Gemini API key — https://aistudio.google.com/apikey

### 1 · Start Qdrant locally

```bash
docker compose up -d qdrant
```

### 2 · Start the backend

```bash
cd backend
cp ../.env.example .env       # then fill in GEMINI_API_KEY
go run ./cmd/server
```

The server boots on `:8080`, ensures the Qdrant collection exists, and
creates a payload index on `document_id` for filtered search.

### 3 · Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Deploying

The repo deploys cleanly to **Render** (backend, Docker) and **Vercel**
(frontend, Next.js). For Qdrant, use the free tier of **Qdrant Cloud**.

### Backend on Render
- Type: Web Service · Docker · root directory `backend`
- Environment:
  ```
  GEMINI_API_KEY=...
  QDRANT_HOST=<cluster-id>.<region>.<cloud>.cloud.qdrant.io
  QDRANT_PORT=6334
  QDRANT_API_KEY=...
  QDRANT_USE_TLS=true
  QDRANT_COLLECTION=notebooklm
  PORT=8080
  ```
- The Dockerfile uses Go 1.25-alpine + poppler-utils.

### Frontend on Vercel
- Root directory: `frontend`
- Framework: Next.js (auto-detected)
- The deployed backend URL is committed in `frontend/.env.production`. To
  override per environment, set `NEXT_PUBLIC_API_URL` in Vercel's
  Environment tab.

### Vector store
- Qdrant Cloud free tier (1 GB) is enough for this assignment.
- The backend opens a TLS gRPC connection and sends the API key in the
  `api-key` metadata header. See `cmd/server/main.go`.
- The collection is created lazily; a payload index on `document_id`
  (keyword type) is created on every startup. Both calls are idempotent.

---

## Repo layout

```
backend/
  cmd/server/         # entrypoint · gRPC dial · graceful shutdown
  internal/
    api/              # gin router + handlers
    chunker/          # recursive character splitter
    embedder/         # Gemini embeddings + worker pool
    ingestion/        # parse → chunk → embed → upsert pipeline
    llm/              # grounded prompt + Gemini generation
    memory/           # session conversation memory
    parser/           # text · pdf (poppler) parsers
    retriever/        # Qdrant filtered search
    store/            # SQLite: documents, sessions, query logs
  migrations/         # SQL schema
  pkg/config/         # env loader
frontend/
  app/
    notebooks/        # archive index
    notebooks/[id]/   # chat + per-document telemetry
    metrics/          # global telemetry
  components/
    ChatPanel.tsx     # the dialogue surface
    ChunkViewer.tsx   # retrieved passages drawer
    DocumentUploader.tsx
    MetricsChart.tsx
    StatusBadge.tsx
  lib/
    api.ts            # backend client
    types.ts          # shared types
docker-compose.yml    # qdrant for local dev
.env.example          # template
```

---

## Notes

- **Eval metrics dropped from the chat response.** MRR, Recall@K, and NDCG
  computed against pseudo-relevance labels are mathematically capped and
  don't reflect retrieval quality. The backend still logs per-query score
  statistics (min/max/mean) to the database; the global telemetry page
  visualizes those.
- **API keys are sensitive.** `.env` is gitignored. Never paste them into
  chat, screenshots, or PR descriptions.
- **The frontend ships its production URL via `frontend/.env.production`.**
  Force-committed despite `.env*` being gitignored — `NEXT_PUBLIC_*` is
  baked into the JS bundle anyway, so it's not a secret.

---

```
// end of file
```
