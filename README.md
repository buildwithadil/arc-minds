# ARC MINDS — Legal Metrology Compliance Checker

Automated compliance checking for retail packages against the Legal Metrology (Packaged Commodities) Rules, 2011. Government officers upload a package photo; the system returns a structured compliance report with field-level pass/fail status.

## Architecture

```
Web App (Next.js 14)  →  API Server (Node/Express)  →  Vision Service (Python/FastAPI)
                                   ↓
                              PostgreSQL
```

| Service | Path | Port | Stack |
|---|---|---|---|
| Web App | `apps/web` | 3000 | Next.js 14, TypeScript, Tailwind |
| API Server | `apps/api` | 4000 | Node.js, Express, TypeScript |
| Vision Service | `apps/vision` | 8000 | Python, FastAPI, PaddleOCR, OpenCV |

## Local Dev Setup

### Prerequisites
- Node.js 20+
- Python 3.10+
- PostgreSQL 15+

### 1. Database
```bash
createdb compliance
psql compliance < apps/api/src/db/schema.sql
```

### 2. Vision Service
```bash
cd apps/vision
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. API Server
```bash
cd apps/api
cp .env.example .env   # fill in DATABASE_URL, JWT_SECRET, LLM_API_KEY
npm install
npm run dev            # http://localhost:4000
```

### 4. Web App
```bash
cd apps/web
cp .env.local.example .env.local
npm install
npm run dev            # http://localhost:3000
```

Or run everything with Docker:
```bash
docker-compose up
```

## Monorepo Structure

```
apps/
  web/           → Next.js officer portal
  api/           → Express API + rule engine
  vision/        → Python OCR + CV service
packages/
  shared-types/  → TypeScript types shared between web and api
rules/
  legal-metrology-2011.json  → Versioned rule definitions
```

## Commit Convention

```
[track] short description

e.g.
[api] add rule engine v1
[web] upload flow initial
[vision] paddleocr integration
[fix] correct shared types export
[rules] add net quantity format check
```

## Team

| Role | Domain |
|---|---|
| Engine Lead | `apps/vision`, `rules/`, repo setup, integration |
| Backend 1 | `apps/api` — core: auth, DB schema, inspections CRUD |
| Backend 2 | `apps/api` — rule engine, LLM extraction, PDF reports |
| Frontend 1 | `apps/web` — login, upload flow, inspection queue |
| Frontend 2 | `apps/web` — results view, bounding boxes, review/override UI |
