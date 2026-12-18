# VetsDrugs Complete System Architecture & Deployment

## 1. System Architecture
VetsDrugs is a centralized platform designed to aggregate, normalize, and distribute veterinary pharmacology data.

### 1.1 Components Overview
*   **Android Client (Kotlin/Jetpack Compose):** Consumes the REST API to provide offline-capable dosage calculators and drug lookup.
*   **Admin/Web Dashboard (React + Vite + Tailwind):** Secure portal for doctors to view complex analytics, search drugs, and override scraper data.
*   **Backend Server (Node.js + Express):** Handles all business logic, authentications (JWT), and interactions with the database and cache.
*   **Scraper System (Node + Puppeteer/Cheerio):** Background worker tasks running on BullMQ/Redis that pull data from authorized sources.
*   **Database (PostgreSQL 16):** Persistent transactional storage, containing drug definitions, species, categories, and users.
*   **Cache/Queue (Redis):** Caches heavy queries (e.g. popular drugs, autocomplete lists) and manages the scraper queues.

---

## 2. Android Integration Workflow

The Android application operates seamlessly with the Node.js API:
1.  **Authentication:** Android uses Retrofit to send `POST /api/auth/login`. Returning JWT is stored securely via Android EncryptedSharedPreferences.
2.  **Sync Strategy:** Uses Android WorkManager to silently sync the `Offline Database Sync` in the background when connected to Wi-Fi. It queries an endpoint like `GET /api/drugs/sync?since=<TIMESTAMP>`.
3.  **Local Storage:** Stores fetched data in a local Room SQLite Database to allow rapid "Dosage Calculator" functionality even inside farm premises without internet.

---

## 3. Production Deployment Workflow

### 3.1 Dockerization Strategy
Deploying the stack requires a single `docker-compose.yml` defining the following services:
1. `postgres` (Main Database)
2. `redis` (Cache & Queue)
3. `api` (Express Node Server built via `npm run build`)
4. `scraper` (Node worker process executing puppeteer scripts)
5. `nginx` (Reverse Proxy handling SSL and routing requests to the API/Admin client)

### 3.2 Deployment Script (VPS/Ubuntu via PM2 option)
If not using Docker, deploy natively on Ubuntu using PM2 for process management:
```bash
# 1. Clone repository
git clone https://github.com/vetsdrugs-tech/vetsdrugs.git && cd vetsdrugs

# 2. Install dependencies & build
npm install
npm run build

# 3. Start Backend with PM2
pm2 start dist/server.cjs --name "vetsdrugs-api"

# 4. Start Scraper Worker
pm2 start server/scraper/worker.ts --name "scraper-worker" --interpreter tsx
```

---

## 4. Scaling Strategy
*   **Database Read-Replicas:** As mobile app clients grow to the thousands, read-replicas of PostgreSQL are spun up. Master DB is only hit for user changes (favorites, settings) and scraper insertions.
*   **Redis Caching Aggression:** All `/api/drugs/search` and category listings are cached for 24 hours (cache easily invalidated via admin dashboard upon scraper updates).
*   **DDoS Protection:** Nginx rate limiters + Cloudflare proxy to handle scraper counter-bots or malicious intent against the API.
*   **Scraping Clusters:** Move the Puppeteer worker to an AWS ECS cluster where scaling tasks in/out based on the number of sites needed to scrape per day is automated.

---

## 5. System Folder Structure
The unified monorepo contains both the React Dashboard and the Node Backend.

```
/vetsdrugs
│
├── /docs                    # Architecture & Deployment Manuals
├── /src                     # React Admin Dashboard & Web Client
│   ├── /components          # Reusable UI Blocks (Tabs, Modals, Nav)
│   ├── /pages               # Route pages (Home, Search, Details, Auth)
│   ├── App.tsx              # React Router
│   └── main.tsx             # Vite Entry Point
│
├── /server                  # Node.js API Backend
│   ├── /db.ts               # PostgreSQL Schema & Sequelize ORM Config
│   └── /scraper             # Puppeteer/Cheerio Web Scraping Jobs
│       └── job.ts           # Crawling script & normalization logic
│
├── server.ts                # Express API Bootstrap & Vite Middleware
├── package.json             # Monorepo Dependencies
└── .env.example             # Configuration Variables
```
