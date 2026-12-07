# CommitReceipt

Paste any public GitHub username or repository URL and print a brutally honest, downloadable crumpled thermal-paper receipt summarizing public coding stats (`PUBLIC REPOS`, `STARS EARNED`, `TOP LANGUAGE`, `COMMITS`, `AFTER MIDNIGHT (00-05)`, `WEEKEND COMMITS`, `LONGEST STREAK`, `EST. COFFEES`, `SUBTOTAL HRS`, and `TOTAL MRR: $0.00`).

- **GitHub Repository:** https://github.com/AdityaPatel555/CommitReceipt
- **Creator Portfolio:** https://aditya-patel-portfolio-jvsl.onrender.com/

---

## Architecture & Tech Stack

- **Monorepo (`npm` workspaces):** `shared/`, `server/`, `client/`
- **Frontend (`client/`):** React 18, Vite 5, Tailwind CSS 3, TypeScript 5, `react-router-dom` v6, `lucide-react`, `html-to-image` (`pixelRatio: 2`)
- **Backend (`server/`):** Node.js 20+, Express 4, TypeScript 5, `zod`, `helmet`, `cors`, `express-rate-limit`, native `fetch`, bounded 6-hour LRU/TTL in-memory cache (max 2,000 entries)
- **Shared Contract (`shared/`):** `@commitreceipt/shared` (`shared/types.ts`)
- **Testing:** Vitest, Supertest, React Testing Library, `jsdom`

---

## Repository Layout

```text
commitreceipt/
├── package.json              # Root workspace scripts (dev, build, test, typecheck)
├── .gitignore
├── vercel.json               # Vercel frontend build & SPA rewrite config
├── render.yaml               # Render free web service blueprint
├── shared/
│   ├── package.json
│   ├── tsconfig.json
│   └── types.ts              # Shared ReceiptData, HealthResponse, ApiErrorResponse types
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   ├── .env.example
│   └── src/
│       ├── index.ts
│       ├── app.ts
│       ├── config/env.ts
│       ├── middleware/       # rateLimiter.ts, errorHandler.ts, requestLogger.ts
│       ├── routes/           # receiptRoutes.ts
│       ├── services/         # githubClient.ts, receiptCalculator.ts, cacheService.ts
│       ├── utils/            # inputParser.ts, diagnosisEngine.ts, errors.ts
│       └── __tests__/
└── client/
    ├── package.json
    ├── tsconfig.json
    ├── tsconfig.node.json
    ├── vite.config.ts
    ├── vitest.config.ts
    ├── tailwind.config.ts
    ├── postcss.config.cjs
    ├── .env.example
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── pages/            # HomePage.tsx, LabsPage.tsx
        ├── components/       # ReceiptCard.tsx, ReceiptInput.tsx, Barcode.tsx, ShareBar.tsx, Footer.tsx
        ├── hooks/            # useReceipt.ts, usePngExport.ts
        ├── lib/              # apiClient.ts, config.ts, inputNormalizer.ts, labsCatalog.ts, sampleReceipt.ts, shareHelpers.ts
        ├── styles/           # index.css, receipt-paper.css
        └── __tests__/
```

---

## Local Development Setup

### Prerequisites
- Node.js `>= 20.0.0`
- npm `>= 10`

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Optional Environment Files
- **Backend (`server/.env`):**
  ```bash
  cp server/.env.example server/.env
  ```
  - Without `GITHUB_TOKEN`, the server runs cleanly in **REST Unauthenticated Fallback Mode** (`60 req/hr`).
  - Adding a free **public-read-only** GitHub Personal Access Token to `GITHUB_TOKEN` raises the quota to `5,000 req/hr` and activates GitHub GraphQL v4 12-month contribution history.
- **Frontend (`client/.env`):**
  ```bash
  cp client/.env.example client/.env
  ```
  - Leave `VITE_API_BASE_URL` blank locally so Vite proxies `/api/*` to `http://localhost:3001`.
  - `VITE_PORTFOLIO_URL` and `VITE_GITHUB_REPO_URL` default to Aditya's portfolio (`https://aditya-patel-portfolio-jvsl.onrender.com/`) and this GitHub repository (`https://github.com/AdityaPatel555/CommitReceipt`).

### 3. Run Both Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001` (`GET http://localhost:3001/api/health`)

---

## Scripts

Run from repository root:

- `npm run dev` — Start Express server (`:3001`) and Vite dev server (`:5173`) concurrently
- `npm run typecheck` — Run `tsc --noEmit` across `shared`, `server`, and `client`
- `npm run build` — Compile `shared`, `server`, and `client` production bundles
- `npm run build:server` — Compile `shared` and `server`
- `npm run build:client` — Compile `shared` and `client`
- `npm run start` — Start compiled Express server (`node dist/index.js` in `server/`)
- `npm test` — Run all Vitest test suites across `server` and `client`

---

## API Endpoints

- `GET /api/health` — Returns `{ status, githubAuthMode, uptimeSeconds, cache }`
- `GET /api/receipt/:username?tzOffset=0` — Generates or returns cached User Mode `ReceiptData`
- `GET /api/receipt/repo/:owner/:repo?tzOffset=0` — Generates or returns cached Repo Mode `ReceiptData`

---

## Data Scope & Timezone Bucketing

- **Nearest-Hour Timezone Bucketing:** Both User Mode and Repo Mode normalize `tzOffset` (integer minutes in `[-720, 840]`) to the nearest whole-hour bucket (`getTimezoneBucketHours(tzOffset) * 60`) before computing local-time classifications (`AFTER MIDNIGHT (00-05)`, `WEEKEND COMMITS`, and local calendar dates/streaks). Using the same canonical bucket offset for both cache keys and metric calculations preserves 6-hour cache reuse across nearby offsets (e.g. `-300` and `-330` both map to bucket `-5` / `-300` minutes) while guaranteeing identical cached outputs.
- **User Mode Scope:** Reads public profile metadata and up to **100 recently updated public repositories** (`type=owner`, excluding forks when non-fork repos exist). When `GITHUB_TOKEN` is set, 12-month commit totals and streak come from GitHub's GraphQL `contributionCalendar` and late-night/weekend stats come from recent public REST events (up to 2 pages of 100 events). Without `GITHUB_TOKEN`, REST-only fallback metrics reflect recent public REST event history only, not complete lifetime GitHub activity.
- **Repo Mode Scope:** Reads public repository metadata, language byte breakdown, and up to the **last 100 commits** (`per_page=100`).

---

## Zero-Cost Deployment (Render + Vercel)

> Keep **Root Directory** set to the repository root (`.`) on both Render and Vercel so npm workspaces (`@commitreceipt/shared`) resolve properly.

### 1. Backend on Render (Free Web Service)
Import the repository using `render.yaml` (or create a Web Service from repo root):
- **Build Command:** `npm install && npm run build:server`
- **Start Command:** `npm run start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `GITHUB_TOKEN=<public-read-only GitHub PAT>`
  - `ALLOWED_ORIGIN=https://<your-vercel-app>.vercel.app` (no trailing slash)

### 2. Frontend on Vercel (Free Hobby Tier)
Import the repository using the root `vercel.json` (**leave Root Directory blank / `.`**, do **not** set it to `client`, because `vercel.json` overrides dashboard build settings and `@commitreceipt/shared` is resolved via root npm workspaces):
- **Root Directory:** `.` *(blank / repository root)*
- **Framework Preset:** `Other` *(controlled via `vercel.json` `"framework": null`)*
- **Install Command:** `npm install --include=dev` *(controlled via `vercel.json`)*
- **Build Command:** `npm run build:client` *(controlled via `vercel.json`)*
- **Output Directory:** `client/dist` *(controlled via `vercel.json`)*
- **Environment Variables:**
  - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` (no trailing slash)
  - `VITE_APP_WATERMARK_DOMAIN=<your-vercel-app>.vercel.app`
  - `VITE_MAKER_NAME=Aditya`
  - `VITE_MAKER_X_HANDLE=` *(optional)*
  - `VITE_PORTFOLIO_URL=https://aditya-patel-portfolio-jvsl.onrender.com/` *(optional override for creator portfolio links)*
  - `VITE_GITHUB_REPO_URL=https://github.com/AdityaPatel555/CommitReceipt` *(optional override for the GitHub Star CTA)*
