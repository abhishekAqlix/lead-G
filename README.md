# Job Enrichment Dashboard

Fetches job postings for **Oracle Apex** and **React** across USA, Germany, and India, then enriches each posting with company info and leadership contacts (CEO/CTO/CFO).

---

## Prerequisites

- **Node.js** ≥ 18
- **MongoDB** running locally on port 27017 (or set `MONGODB_URI`)
- **Git** (optional)

---

## Quick Start

### 1. Install all dependencies

```bash
npm run install:all
```

### 2. Install Playwright browser (one-time)

```bash
cd backend && npx playwright install chromium && cd ..
```

### 3. Configure environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env if needed (MongoDB URI, ports, etc.)
```

### 4. Seed sample data (optional but recommended)

```bash
npm run seed
```

### 5. Start dev servers

```bash
npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000
- **Health check**: http://localhost:5000/health

---

## Usage

1. **Open** http://localhost:5173
2. **Seed data** is pre-loaded so you'll see jobs immediately
3. Click **"Fetch Jobs"** to pull real-time jobs from all sources
4. Click **"Enrich Data"** to enrich pending jobs with company & leadership data
5. Click **"View Details"** on any row to see leadership contacts and company info
6. Use filters to narrow by keyword, location, source, or enrichment status

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/jobs` | List jobs with filters (`keyword`, `location`, `source`, `enriched`, `page`, `limit`) |
| GET | `/api/jobs/stats` | Aggregated counts by source/keyword |
| GET | `/api/companies` | List companies |
| GET | `/api/companies/:id` | Company detail with contacts |
| POST | `/api/companies/:id/enrich` | Re-trigger enrichment |
| GET | `/api/refresh` | Fetch/enrich status |
| POST | `/api/refresh/jobs` | Trigger job fetch |
| POST | `/api/refresh/enrich` | Trigger enrichment batch |
| GET | `/health` | Health check |

---

## Job Sources

| Source | Type | Coverage |
|--------|------|----------|
| RemoteOK | JSON API | Worldwide / Remote |
| Remotive | JSON API | Worldwide / Remote |
| We Work Remotely | RSS feed | Worldwide / Remote |
| Arbeitnow | JSON API | Germany / Europe |
| Indeed | Playwright scraper | USA, Germany, India |

> **Note**: Indeed scraping may be blocked by CAPTCHA depending on your IP.  
> The first four sources are free JSON APIs and work reliably.

---

## Architecture

```
backend/
├── src/
│   ├── app.js                          # Express entry point
│   ├── config/database.js              # Mongoose connection
│   ├── models/                         # Job, Company, Contact schemas
│   ├── services/
│   │   ├── jobFetcher/                 # Per-source fetchers + orchestrator
│   │   ├── companyEnrichment/          # Domain finder + website scraper
│   │   └── contactFinder/             # Team page scraper + email generator
│   ├── queue/index.js                  # In-memory retry queue
│   ├── routes/                         # jobs, companies, refresh
│   ├── middleware/rateLimiter.js
│   └── utils/                          # logger, retry, sleep

frontend/
├── src/
│   ├── App.jsx                         # Root component + state
│   ├── components/
│   │   ├── JobTable.jsx               # Main data table
│   │   ├── ContactModal.jsx           # Slide-in contact detail
│   │   ├── SearchFilters.jsx          # Filter controls
│   │   ├── Pagination.jsx             # Page navigation
│   │   └── StatsBar.jsx              # Aggregated stats
│   └── services/api.js               # Axios client
```

---

## Ethical Scraping

- Rate limiting applied: 1.5–5 s delays between requests
- Playwright browser closes after each session
- Global API rate limit: 300 requests / 15 min
- Respects HTTP errors and bails on CAPTCHA detection
