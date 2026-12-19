# 1. Project overview

- **Project name:** CloudSalah
- **Name and roll number:** Manan Jain, 2500320100676
- **Problem chosen:** Problem 2, CloudWise (service-model and cost advisor)
- **Summary:** Cloud advisor that recommends service models, compares monthly costs and simulates auto-scaling.

CloudSalah helps a startup decide how to run its workload on the cloud. The user enters users, a 24-hour traffic curve, storage, data transfer, whether OS-level control is needed and whether data must stay on campus. The app recommends a service model and a deployment model with reasons, compares the monthly cost of five options using the fictional ABES Cloud rate card, and simulates elastic scaling over 24 hours. Scenarios can be saved to a cloud database, shared by URL and compared side by side.

# 2. System parameters

All values are kept in one file: **`lib/config.js`**.

| Parameter | Value | Where |
|---|---|---|
| Target utilisation | 70% per instance | `CONFIG.targetUtilisation` |
| Minimum instances | 1, at every hour | `CONFIG.minInstances` |
| Scale-up delay | 1 hour (a new instance serves traffic from the next hour) | `CONFIG.scaleUpDelayHours` |

The ABES Cloud rate card (VM prices and capacities, reserved discount, PaaS, SaaS, on-premise, storage and transfer) is in the same file as `RATES`.

Instances needed in an hour = ceiling(requests per second / (instance capacity x target utilisation)), never below the minimum. This is implemented in `lib/calc.js` (`instancesNeeded`).

**Assumptions where the problem statement was not specific**

1. SaaS: storage and data transfer are included in the subscription, so they are shown as 0.
2. On-premise: the server is our own hardware, so cloud storage and transfer charges are 0. The monthly cost is the one-time price spread over 36 months plus the monthly upkeep, per server. The number of servers is set by the peak traffic.
3. Reserved IaaS is sized for the peak hour, with 40% off, and charged for all 720 hours.
4. Community cloud is never recommended, because the form does not ask whether several institutions share the setup. This is listed on the "How we decide" page.
5. Scale-up delay: the instances running in hour h are the ones that were needed for the traffic of hour h-1. The 24-hour curve repeats every day, so hour 0 uses hour 23. An SLA breach hour is an hour where running instances are fewer than needed.

# 3. Technical architecture

![Architecture diagram](docs/architecture.png)

| Layer | Service used | Where it runs | Service model | Why |
|---|---|---|---|---|
| Frontend (UI) | Next.js (React) pages | Vercel | PaaS | We only push code. Vercel manages servers, TLS and the CDN. |
| Backend (API) | Next.js API routes as serverless functions | Vercel | PaaS (serverless) | No server to manage. Functions start per request and scale automatically. |
| Database | Neon Postgres (`scenarios` table, JSONB columns) | Neon, AWS Asia Pacific (Singapore) | PaaS (managed database) | Backups, patching and scaling are handled by Neon. It scales to zero when idle. |
| Object storage | Not needed | - | - | The app stores no files. |
| Code and deployment | GitHub public repository | GitHub | SaaS | Hosted source control. Every push to `main` triggers a Vercel deployment. |

**Deployment model:** public cloud. Vercel, Neon and GitHub are shared, internet-facing services.

**Stateless design:** nothing important lives in server memory or on the server's disk. Saved scenarios are in Neon, so a restart or redeploy loses no data. The result of a scenario is recomputed on the server before it is saved.

**No secrets in code:** the database connection string is stored only as the `DATABASE_URL` environment variable (in `.env.local` on the laptop and in Vercel settings online). `.env.example` lists the name only.

# 4. Proof of zero cost

| Service | Plan |
|---|---|
| Vercel | Hobby (free) |
| Neon | Free plan |
| GitHub | Free, public repository |

No card was entered on any platform, and no paid or pay-as-you-go plan was started.

# 5. Scaling to 800 users

If all 800 students use the app at once:

- **Frontend and API:** Vercel serverless functions start more copies as requests arrive, so the page and the pure calculations in `/api/estimate` scale out without any change. `/api/estimate` does no database work and keeps no state.
- **What fails first:** the database and the free-tier limits. Saving a scenario needs a Postgres connection, and the free Neon database has limited compute and connections. After 5 minutes idle it scales to zero, so the first query is slower. The Vercel Hobby plan also has a monthly cap on function calls (about 100,000), and over the limit the project pauses instead of being billed.
- **How elasticity handles it:** the app already uses Neon's pooled connection string, which shares a small number of database connections between many short-lived functions. For more load we would raise the Neon compute size and autoscaling range, move to a higher Vercel plan, and cache read-only results (for example the "How we decide" page and saved scenario pages) at the CDN.

# 6. Setup and API

**Run locally**

```
git clone https://github.com/mananjain-006/Cloudsalah.git
cd Cloudsalah
npm install
```

Create a file `.env.local` in the project root (copy `.env.example`) and set the variable:

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string (pooled) |

Create the table once in the Neon SQL Editor:

```sql
CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  input JSONB NOT NULL,
  result JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Then run `npm run dev` and open http://localhost:3000.

**Pages**

| Page | Purpose |
|---|---|
| `/` | Workload form, cost table, recommendation, elasticity simulator, save scenario |
| `/how-we-decide` | Every recommendation rule |
| `/scenario/{id}` | A saved scenario with its own shareable URL |
| `/compare` | Two saved scenarios side by side |

**API endpoints**

| Method and path | Description |
|---|---|
| `GET /health` | Returns `{ "roll_no", "problem", "commit" }`. The commit is the Git commit that was deployed. |
| `POST /api/estimate` | Takes a workload as JSON and returns the full cost breakdown, recommendation and simulation. |
| `POST /api/scenarios` | Saves a scenario. Body: `{ "name": "...", "input": { ...workload } }`. Returns `201 { "id": "..." }`. |
| `GET /api/scenarios` | Lists the latest saved scenarios (`id`, `name`, `created_at`). |
| `GET /api/scenarios/{id}` | Returns one saved scenario, or `404` if it does not exist. |

**`POST /api/estimate` request**

```json
{
  "users": 100,
  "traffic": [20,20,20,20,20,30,50,80,120,150,160,160,150,140,130,120,110,100,90,80,60,40,30,20],
  "storageGb": 50,
  "dataOutGb": 100,
  "osControl": false,
  "dataOnCampus": false
}
```

- `traffic` must be exactly 24 numbers (requests per second, one per hour), each 0 or more.
- `users`, `storageGb` and `dataOutGb` must be numbers, 0 or more.
- `osControl` and `dataOnCampus` are true or false.

**Response (shortened)**

```json
{
  "peakRps": 160,
  "options": [
    { "key": "iaas_on_demand", "label": "IaaS on-demand", "detail": "small VM",
      "compute": 4920, "storage": 100, "transfer": 500, "total": 5520 }
  ],
  "cheapest": "iaas_on_demand",
  "recommendation": {
    "serviceModel": "PaaS",
    "deploymentModel": "Public",
    "reasons": ["..."]
  },
  "simulation": {
    "size": "small", "fixedInstances": 3, "wastePercent": 43.06,
    "fixedCost": 8640, "scaledCost": 4920, "saved": 3720,
    "breachHours": [7, 9]
  }
}
```

`options` holds five entries: IaaS on-demand, IaaS reserved, PaaS, SaaS and On-premise. Invalid input returns status `400` with `{ "error": "message" }`.

# 7. Important links

- **Live demo:** https://cloudsalah-b5iq.vercel.app
- **/health:** https://cloudsalah-b5iq.vercel.app/health
- **GitHub repository:** https://github.com/mananjain-006/Cloudsalah
- **Demo video:** https://drive.google.com/drive/folders/1PJX1A7_cZWEyfsROLLOeQHj6_osyBbbE?usp=sharing

# 8. Declaration

This is my own individual work, done in the 48 hours, and I can explain every part of it.

**AI tools used:** I used Claude (Anthropic's AI assistant) for step-by-step guidance, drafting code, explaining concepts and fixing errors while building this project. I ran, tested and edited the code myself.
<!-- If you also used GitHub Copilot or any other AI tool, add it to the line above. -->
