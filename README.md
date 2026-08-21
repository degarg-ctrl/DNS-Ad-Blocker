<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Expo_SDK-54-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 54" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Railway-Deployed-0B0D17?style=for-the-badge&logo=railway&logoColor=white" alt="Railway" />
  <img src="https://img.shields.io/badge/Platform-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android" />
</p>

<h1 align="center">🛡️ ShieldDNS</h1>
<p align="center"><strong>Device-Wide Android Ad & Threat Blocker — Powered by a Custom DNS Server</strong></p>
<p align="center"><em>Block ads, trackers, malware, and phishing across every app on your phone — not just the browser.</em></p>

---

## 📖 About

ShieldDNS intercepts DNS queries at the network level, blocking 170,000+ ad, tracker, and malware domains **before they ever connect**. It works on every app — Chrome, Instagram, games, background services — because it operates below the application layer via Android's built-in **Private DNS** setting (no root, no VPN).

It's two things:
1. **A Node.js DNS server** that checks every domain lookup against an in-memory blocklist and returns `NXDOMAIN` for blocked domains or forwards to Google DNS (`8.8.8.8`) for everything else.
2. **A React Native app** (Expo SDK 54) with a dashboard, block logs, and custom blacklist management.

---

## 🏗️ Architecture

```
📱 Android Phone ──DNS query──▶ 🛡️ ShieldDNS (Railway, port 53)
                                    │
                         ┌──────────┴──────────┐
                         │  In-Memory Set       │
                         │  170k+ domains, O(1) │
                         └──────────┬──────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    ▼                               ▼
              🚫 BLOCKED                      ✅ ALLOWED
         Return NXDOMAIN                Forward to 8.8.8.8
         Log to MongoDB                 Return real IP
         (fire-and-forget)
```

**Android activation:** `Settings → Network & Internet → Private DNS → enter Railway hostname`

---

## ⚡ What Makes This Non-Trivial

| Decision | Why It Matters |
|---|---|
| **In-memory `Set` for blocklist** | DNS needs < 50ms — a MongoDB lookup per query would be 10–100x slower. Load once on boot, O(1) lookups in memory |
| **Fire-and-forget DB writes** | `recordBlock()` is never `await`-ed in the DNS handler — response goes out immediately, DB write happens after |
| **TTL index on BlockLog** | Logs auto-delete after 30 days via MongoDB TTL index — no cron job needed |
| **Atomic `$inc` for stats** | No read-modify-write race condition when concurrent queries hit simultaneously |
| **Parent domain matching** | `sub.doubleclick.net` → also checks `doubleclick.net` — catches subdomains automatically |
| **SDK 54 fixes pre-applied** | `newArchEnabled: false`, no reanimated/gesture-handler, AsyncStorage pinned to 2.2.0 |

---

## 🧰 Tech Stack

| Layer | Technology | Why |
|---|---|---|
| DNS Server | `dns2` ^2.1.0 | Lightweight UDP+TCP DNS in Node.js |
| REST API | Express ^4.21.2 | Minimal overhead for 10 endpoints |
| Database | MongoDB Atlas (Mongoose ^8.9.5) | TTL indexes, atomic `$inc`, free tier |
| Blocklist | StevenBlack Hosts | 170k+ domains, community-maintained |
| Frontend | React Native / Expo SDK 54 | Android-only, RN 0.81.5 |
| State | Zustand ^5.0.3 | Single store, no boilerplate |
| Navigation | React Navigation v7 | Bottom tabs (Dashboard / Logs / Blacklist) |
| Charts | react-native-gifted-charts | Hermes-safe, no native compilation |
| Deployment | Railway | Supports UDP port 53 (Render is TCP-only) |

---

## 📂 Project Structure

```
DNSBlocker/
├── App.js                          ← Entry point
├── app.json                        ← Expo config
├── package.json                    ← Frontend deps
│
├── backend/
│   ├── server.js                   ← DNS server + Express + boot sequence
│   ├── .env.example
│   ├── models/                     ← BlockLog, CustomBlacklist, Stats
│   ├── routes/                     ← /api/stats, /api/blacklist, /api/settings
│   └── utils/                      ← blocklist loader, threat classifier, upstream resolver
│
├── src/
│   ├── api/client.js               ← Axios instance
│   ├── store/dnsStore.js           ← Zustand store
│   ├── navigation/AppNavigator.js  ← Bottom tab navigator
│   ├── screens/                    ← Dashboard, Logs, Blacklist
│   ├── components/                 ← BlockToggle, StatCard, DomainRow, ThreatBadge, Chart
│   └── constants/                  ← Color theme + threat category colors
│
└── docs/CHANGELOG.md
```

---

## 🚀 Getting Started

### Backend

```bash
cd DNSBlocker/backend
npm install
cp .env.example .env       # paste your MongoDB Atlas URI
node server.js             # needs Admin/root for port 53
```

> **Port 53 requires elevated privileges.** Run as Administrator on Windows or `sudo` on Linux/macOS.  
> To test REST API only (no DNS), the Express server on port 3000 works without elevation.

**Quick verification:**

```bash
curl http://localhost:3000/api/health      # health check
curl http://localhost:3000/api/settings    # blocklist loaded?
curl -X POST http://localhost:3000/api/settings/toggle   # toggle blocking
```

### Frontend

```bash
cd DNSBlocker
npm install
npx expo install --fix     # fix version mismatches
npx expo start --clear
```

> Update `src/api/client.js` with your machine's LAN IP (e.g. `http://192.168.1.x:3000`) for physical device testing.

---

## ☁️ Railway Deployment

1. Push `backend/` to GitHub
2. New project on [railway.app](https://railway.app) → deploy from repo
3. Set env vars: `MONGO_URI`, `UPSTREAM_DNS=8.8.8.8`, `BLOCKLIST_URL` (see `.env.example`)
4. Railway auto-sets `PORT` — `server.js` already reads it
5. Copy the Railway hostname → paste into `src/api/client.js` as `BASE_URL`

**Then on Android:** `Settings → Network & Internet → Private DNS → enter Railway hostname`  
Every DNS query on your device now goes through ShieldDNS.

> **Free tier note:** Railway may sleep after inactivity. For always-on DNS, upgrade to Hobby ($5/mo).

---

## 🔌 API Endpoints

All responses use `{ "data": ..., "error": null }` envelope.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Server status + blocklist size |
| `GET` | `/api/stats` | Today + all-time blocked/allowed/dangerous |
| `GET` | `/api/stats/history` | Last 7 days (chart data) |
| `GET` | `/api/stats/logs` | Last 50 blocked domains |
| `GET` | `/api/settings` | Blocking state + blocklist size |
| `POST` | `/api/settings/toggle` | Flip blocking on/off |
| `POST` | `/api/settings/reload` | Re-fetch blocklist |
| `GET` | `/api/blacklist` | List custom blocked domains |
| `POST` | `/api/blacklist` | Add domain `{ domain, note }` |
| `DELETE` | `/api/blacklist/:id` | Remove custom domain |

---

## 🔧 Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | ✅ | — | MongoDB Atlas connection string |
| `PORT` | ❌ | `3000` | Express port (Railway sets automatically) |
| `UPSTREAM_DNS` | ❌ | `8.8.8.8` | Upstream DNS for allowed queries |
| `BLOCKLIST_URL` | ❌ | StevenBlack GitHub | Hosts-format blocklist URL |

---

<p align="center"><sub>Built by Devansh — a DNS server that actually blocks ads, not just talks about it.</sub></p>
