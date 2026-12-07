# CommitReceipt 🧾☕

**Print your GitHub suffering.**

Paste any public GitHub username or repo URL and get a brutally honest, crumpled thermal-paper receipt of your late-night commits, caffeine debt, and `$0.00` MRR.

**Zero login. Zero OAuth. Strictly public GitHub activity.**

👉 **[Print your receipt live at commit-receipt.vercel.app](https://commit-receipt.vercel.app/)**

| Paste any username or repo | Get your thermal receipt |
| :---: | :---: |
| ![CommitReceipt input screen](docs/hero.png) | ![CommitReceipt printed thermal-paper receipt](docs/receipt.jpg) |

---

## What's on the receipt?

Your public GitHub history, itemized by `CASHIER: GIT-BLAME`:

- **Public Repos & Stars Earned** — proof that you shipped things (or at least initialized them).
- **Top Language** — whatever you've been arguing with the compiler in most.
- **Commits (12mo)** — the raw damage.
- **After Midnight (00–05) & Weekend Commits** — questionable life choices, timestamped.
- **Longest Streak** — how long you kept the green squares alive.
- **Est. Coffees & Subtotal Hours** — approximate caffeine burned in the process.
- **Imposter Syndrome Tax (`100%`)** — mandatory on all developer orders.
- **Total MRR (`$0.00`)** — we're in it for the love of the game.

---

## Possible Diagnoses 🩺

Every receipt ends with a custom diagnosis based on your commit habits, including:

- `CERTIFIED NOCTURNAL BUG FACTORY`
- `ALLERGIC TO TOUCHING GRASS`
- `GREEN-SQUARE ADDICT (SEND HELP)`
- `SERIAL SIDE-PROJECT STARTER`
- `ACCIDENTAL OPEN-SOURCE CELEBRITY`
- `STEALTH MODE OR PRIVATE REPO NINJA`
- `PROFESSIONAL LURKER (ZERO PUBLIC CRIMES)`
- `SHIPPING AT 2AM FOR $0.00 MRR`

---

## What you can do with it

- **User Mode & Repo Mode** — roast a whole GitHub profile (`@torvalds`, `@gaearon`, `@sindresorhus`) or a single repository URL.
- **Download as PNG** — save a crisp thermal-paper receipt image to flex (or cry over) later.
- **Shareable Links & One-Click X Share** — send friends straight to `?u=username` or `?repo=owner/repo`.
- **No Sign-In Required** — works completely off public GitHub data.

---

## Run it locally

Want to print receipts on your own machine? You just need **Node.js 20+** and **npm 10+**:

```bash
git clone https://github.com/AdityaPatel555/CommitReceipt.git
cd CommitReceipt
npm install
npm run dev
```

That's it! Open `http://localhost:5173` in your browser (the local API runs on `http://localhost:3001`).

<details>
<summary>Optional: bump GitHub rate limits or check workspace scripts</summary>

- **Higher GitHub limits (optional):** Copy `server/.env.example` to `server/.env` and add a free public-read-only `GITHUB_TOKEN`. Without it, CommitReceipt still works in unauthenticated fallback mode (`60 req/hr`); with it, you get `5,000 req/hr` and full 12-month GraphQL contribution history.
- **Frontend config (optional):** Copy `client/.env.example` to `client/.env` if you want to point it at a custom backend (`VITE_API_BASE_URL`) or customize the watermark/maker links.
- **Useful commands:**
  - `npm run dev` — start both frontend and backend locally
  - `npm test` — run server & client tests
  - `npm run typecheck` — check TypeScript types across `shared`, `server`, and `client`
  - `npm run build` — build everything for production

</details>

---

Made by [Aditya Patel](https://aditya-patel-portfolio-jvsl.onrender.com/) · Built with React, TypeScript, Express, and too much coffee.
