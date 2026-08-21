# ShieldDNS (DNS-ADblocker) — AI Agent Context & Knowledge Base

> **Purpose:** This document is an all-in-one technical context file designed for AI coding agents and developers working on **ShieldDNS**. It details the architecture, codebase structure, design decisions, hard constraints, API contracts, database schemas, and workflows.

---

## 1. Executive Summary

**ShieldDNS** is an open-source, device-wide Android ad, tracker, and malware blocker powered by a custom Node.js DNS server paired with an Express REST API and a React Native (Expo SDK 54) mobile management app.

- **Primary Mechanism:** Leverages Android's built-in **Private DNS (DNS-over-TLS)**. Pointing the device's Private DNS to the server routes all device-wide DNS queries (apps, browsers, background services) through ShieldDNS without requiring root or a local battery-draining VPN.
- **Filtering Logic:** Checks incoming domain lookups against an in-memory `Set<string>` containing **170,000+ domains** (from StevenBlack hosts + custom user blacklist) with parent-domain hierarchy matching.
- **Response Behavior:**
  - **Blocked domains:** Responds immediately with **`NXDOMAIN`** (RCODE 3). Asynchronously writes event to MongoDB (fire-and-forget).
  - **Allowed domains:** Proxies the query upstream to **`8.8.8.8` (Google DNS)** and relays the real IP back to the client.

---

## 2. System Architecture & Request Lifecycle

```
┌───────────────────────────────────────────────────────────┐
│                      Android Device                       │
│  (Private DNS: shielddns.railway.app / Local Port 53)     │
└─────────────────────────────┬─────────────────────────────┘
                              │
                    DNS Query (UDP/TCP: 53)
                              ▼
┌───────────────────────────────────────────────────────────┐
│              ShieldDNS Server (Node.js / dns2)            │
│                                                           │
│  1. Check in-memory Set<string> (O(1) lookup + subdomains)│
└──────────────┬─────────────────────────────┬──────────────┘
               │                             │
        [Domain in Set]              [Domain NOT in Set]
               ▼                             ▼
       🚫 BLOCKED QUERY               ✅ ALLOWED QUERY
   ┌───────────────────────┐     ┌───────────────────────┐
   │ • Return NXDOMAIN     │     │ • Forward to 8.8.8.8  │
   │   (RCODE 3, <50ms)    │     │ • Return upstream IP  │
   │ • Fire-and-forget:    │     │ • Async $inc stats    │
   │   - BlockLog.create() │     └───────────────────────┘
   │   - Stats.$inc()      │
   └───────────────────────┘
               │
               ▼
┌───────────────────────────────────────────────────────────┐
│                  MongoDB Atlas Cluster                    │
│   • BlockLog (TTL: 30 days)                               │
│   • Stats (Daily aggregates with atomic $inc)             │
│   • CustomBlacklist (Dynamic user-added rules)            │
└─────────────────────────────▲─────────────────────────────┘
                              │
                    REST API (Port 3000)
                              │
┌───────────────────────────────────────────────────────────┐
│             ShieldDNS Mobile App (React Native)           │
│   • Dashboard (Metrics, toggle switch, 7-day chart)       │
│   • Logs Screen (Last 50 blocked queries + threat badges) │
│   • Blacklist Screen (CRUD custom blocked domains)        │
└───────────────────────────────────────────────────────────┘
```

---

## 3. Tech Stack Reference

| Layer | Technology | Version | Purpose & Key Details |
|---|---|---|---|
| **DNS Engine** | `dns2` | `^2.1.0` | Native Node.js UDP & TCP port 53 DNS server |
| **REST API** | `express`, `cors` | `^4.21.2` | Admin/stats API for mobile app |
| **Database** | `mongoose` / MongoDB Atlas | `^8.9.5` | Daily aggregates, TTL log expiration, custom blacklists |
| **Upstream DNS** | `dns2.UDPClient` | `^2.1.0` | Proxies allowed queries to `8.8.8.8:53` |
| **Mobile Frontend** | React Native / Expo | SDK 54 (`0.81.5`) | Android-focused control dashboard |
| **State Management** | `zustand` | `^5.0.3` | Lightweight global store (`dnsStore.js`) |
| **Mobile Navigation** | `@react-navigation/bottom-tabs` | `^7.2.0` | Bottom tabs: Dashboard, Logs, Blacklist |
| **Data Visualization**| `react-native-gifted-charts` | `^1.4.58` | Hermes-safe bar chart for blocked domain trends |
| **Icons & SVG** | `react-native-vector-icons`, `react-native-svg` | `^10.2.0`, `15.11.2` | Vector icons + SVG chart rendering |
| **HTTP Client** | `axios` | `^1.7.9` | Single client instance with base URL configuration |
| **Deployment Target** | Railway / Linux VPS | — | Free/Hobby tier supporting UDP & TCP port 53 |

---

## 4. Repository Directory Structure

```
DNS-ADblocker/
├── App.js                          # Mobile app entry point
├── app.json                        # Expo configuration (newArchEnabled: false)
├── babel.config.js                 # Babel preset configuration
├── metro.config.js                 # Metro bundler configuration
├── package.json                    # Frontend dependencies
├── PROJECT_RULES.md                # Project-specific coding rules & architectural constraints
├── PROJECT_CONTEXT.md              # THIS FILE (Comprehensive agent context)
├── README.md                       # Public documentation & setup guide
│
├── backend/
│   ├── server.js                   # DNS server + Express app + Mongo lifecycle
│   ├── test_server.js              # Full-suite test script for DNS & REST endpoints
│   ├── package.json                # Backend dependencies
│   ├── .env.example                # Example environment variables
│   │
│   ├── models/
│   │   ├── BlockLog.js             # Mongoose schema: domain, category, isDangerous, TTL index
│   │   ├── CustomBlacklist.js      # Mongoose schema: user-added custom domains & notes
│   │   └── Stats.js                # Mongoose schema: daily aggregates (totalBlocked, topDomains)
│   │
│   ├── routes/
│   │   ├── stats.js                # GET /api/stats, GET /api/stats/history, GET /api/stats/logs
│   │   ├── blacklist.js            # GET/POST /api/blacklist, DELETE /api/blacklist/:id
│   │   └── settings.js             # GET /api/settings, POST /toggle, POST /reload
│   │
│   └── utils/
│       ├── blocklist.js            # StevenBlack loader, Set<string>, parent domain matcher
│       ├── threatCategories.js     # Keyword/TLD classifier (malware, phishing, ads, etc.)
│       └── upstreamResolver.js     # Upstream DNS forwarder (handles type names & numeric IDs)
│
├── src/
│   ├── api/
│   │   └── client.js               # Axios instance + organized API service functions
│   ├── constants/
│   │   ├── colors.js               # Theme colors (dark background #0F172A, accents)
│   │   └── threatColors.js         # Color mapping & labels for threat categories
│   ├── store/
│   │   └── dnsStore.js             # Zustand store: stats, logs, blacklist, isBlocking
│   ├── navigation/
│   │   └── AppNavigator.js         # NavigationContainer with BottomTabNavigator
│   ├── screens/
│   │   ├── DashboardScreen.js      # Main screen: toggle, stat cards, top domains chart
│   │   ├── LogsScreen.js           # Live blocked domain feed with threat badges & pull-to-refresh
│   │   └── BlacklistScreen.js      # Custom rule management (add modal + swipe-to-delete)
│   └── components/
│       ├── BlockToggle.js          # Switch toggle for pausing/resuming DNS blocking
│       ├── StatCard.js             # Metric card (Total Blocked, Today, Dangerous)
│       ├── DomainRow.js            # Single blocked domain item with threat pill badge
│       ├── ThreatBadge.js          # Colored pill badge based on threat classification
│       ├── TopDomainsChart.js      # Bar chart powered by react-native-gifted-charts
│       └── ui/
│           ├── EmptyState.js       # Reusable empty list placeholder
│           └── SkeletonCard.js     # Loading skeleton placeholder
│
└── docs/
    └── CHANGELOG.md                # Project development changelog
```

---

## 5. Critical Technical Constraints & Architectural Rules

Any agent modifying this repository **MUST** adhere to the following rules:

### A. Performance & DNS Response Time
1. **Never query MongoDB synchronously during a DNS request.**
   - All lookups must hit the in-memory `Set<string>` in `backend/utils/blocklist.js` for O(1) matching (< 50ms latency).
2. **Fire-and-forget DB logging:**
   - `recordBlock()` and `recordAllow()` in `backend/server.js` must NEVER be `await`-ed inside the DNS handler. The DNS response packet must be sent to the client immediately.
3. **Subdomain Hierarchy Matching:**
   - When a client queries `sub.ads.doubleclick.net`, `isBlocked()` splits parts and checks:
     1. `sub.ads.doubleclick.net`
     2. `ads.doubleclick.net`
     3. `doubleclick.net`
4. **Reserved Domain Immunity:**
   - `localhost`, `*.local`, and `*.internal` are strictly whitelisted and never blocked.
5. **RFC Response Code:**
   - Blocked domains return `response.header.rcode = 3` (`NXDOMAIN`), never `0.0.0.0` or empty A records.

### B. React Native / Expo SDK 54 Constraints (Hard Lessons)
1. **`newArchEnabled: false` in `app.json` is mandatory.**
   - React Native New Architecture causes URL protocol getter crashes on Android with Expo SDK 54. Keep it `false`.
2. **NO `react-native-reanimated` or `react-native-gesture-handler`.**
   - Avoid adding reanimated or gesture handler dependencies; they cause ABI/Hermes compatibility issues with SDK 54. Use React Native's built-in `Animated` and standard touchables.
3. **`@react-native-async-storage/async-storage` must stay pinned to `2.2.0`.**
4. **`babel.config.js`:** Must contain only `babel-preset-expo`. No reanimated plugins.
5. **Peer dependencies:** `react-native-svg` and `expo-font` are explicitly installed as peer deps for `react-native-gifted-charts` and `react-native-vector-icons`.

### C. Database & In-Memory Fallback
1. **In-Memory Graceful Degradation:**
   - If `MONGO_URI` is not provided or MongoDB Atlas is down, the server logs a warning and continues running purely in-memory (DNS resolution and in-memory Set still work, DB operations silently skip).
2. **TTL Auto-cleanup:**
   - `BlockLog` has `{ expireAfterSeconds: 2592000 }` (30 days) on `timestamp`. No manual purge jobs required.
3. **Atomic Counter Increments:**
   - Daily `Stats` updates use MongoDB `$inc` and `$push` with `$slice` to avoid read-modify-write race conditions.

---

## 6. REST API Contract

All REST endpoints adhere to a standardized JSON response envelope:
```json
// Success
{ "data": <payload>, "error": null }

// Failure
{ "data": null, "error": "<error message string>" }
```

### Endpoints Overview

| Method | Endpoint | Description | Request Body | Response `data` Shape |
|---|---|---|---|---|
| `GET` | `/api/health` | Healthcheck & blocklist status | None | `{ status: "ok", blocklistSize: number, dbConnected: boolean, timestamp: string }` |
| `GET` | `/api/stats` | Summary statistics | None | `{ totalBlocked: number, totalAllowed: number, dangerousCount: number, todayBlocked: number, blocklistSize: number }` |
| `GET` | `/api/stats/history`| Last 7 days statistics for charts | None | `Array<{ date: "YYYY-MM-DD", totalBlocked: number, totalAllowed: number, dangerousCount: number }>` |
| `GET` | `/api/stats/logs` | 50 most recent blocked events | None | `Array<{ _id: string, domain: string, category: string, isDangerous: boolean, timestamp: string }>` |
| `GET` | `/api/settings` | Current blocking switch status | None | `{ isBlocking: boolean, blocklistSize: number }` |
| `POST`| `/api/settings/toggle` | Toggle blocking on/off | None | `{ isBlocking: boolean }` |
| `POST`| `/api/settings/reload` | Re-fetch StevenBlack hosts + merge custom | None | `{ count: number }` |
| `GET` | `/api/blacklist` | Get all custom blacklist rules | None | `Array<{ _id: string, domain: string, note: string, addedAt: string }>` |
| `POST`| `/api/blacklist` | Add a new custom domain rule | `{ "domain": "example.com", "note": "optional note" }` | `{ _id: string, domain: string, note: string, addedAt: string }` |
| `DELETE`| `/api/blacklist/:id` | Delete custom blacklist rule | None | `{ message: "Removed from blacklist", domain: string }` |

---

## 7. Data Models (Mongoose)

### `BlockLog` (`backend/models/BlockLog.js`)
```javascript
{
  domain:      { type: String, required: true, index: true },
  timestamp:   { type: Date, default: Date.now, index: { expires: 2592000 } }, // 30-day TTL
  category:    { type: String, default: 'ads', enum: ['ads', 'tracking', 'malware', 'phishing', 'gambling', 'adult', 'cryptomining', 'custom', 'other'] },
  isDangerous: { type: Boolean, default: false },
}
```

### `CustomBlacklist` (`backend/models/CustomBlacklist.js`)
```javascript
{
  domain:  { type: String, required: true, unique: true, lowercase: true, trim: true },
  note:    { type: String, default: '' },
  addedAt: { type: Date, default: Date.now },
}
```

### `Stats` (`backend/models/Stats.js`)
```javascript
{
  date:           { type: String, required: true, unique: true }, // "YYYY-MM-DD"
  totalBlocked:   { type: Number, default: 0 },
  totalAllowed:   { type: Number, default: 0 },
  dangerousCount: { type: Number, default: 0 },
  topDomains:     [{ domain: String, count: Number }],
}
```

---

## 8. Threat Categorization Engine (`backend/utils/threatCategories.js`)

Domains are classified on-the-fly when blocked:
- **`malware` / `phishing` / `cryptomining`:** Marked `isDangerous = true` (highlighted in red on UI).
- **`tracking` / `ads` / `gambling` / `adult`:** Marked `isDangerous = false`.
- **Classification Logic:**
  - Evaluated using keyword matching, domain lists, and known regex patterns.
  - Custom user rules receive category `custom`.
  - Default fallback for unmatched StevenBlack domains is `ads`.

---

## 9. Environment Variables & Setup

### `backend/.env`
```env
# MongoDB Atlas connection string (optional - falls back to in-memory)
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/shielddns?retryWrites=true&w=majority

# Port for Express REST API (Default: 3000, Railway assigns dynamically)
PORT=3000

# Port for DNS server (Default: 53)
DNS_PORT=53

# Upstream DNS resolver for allowed queries (Default: 8.8.8.8)
UPSTREAM_DNS=8.8.8.8

# Hosts blocklist source (Default: StevenBlack unified hosts)
BLOCKLIST_URL=https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts
```

---

## 10. Local Development & Verification

### Running the Backend
```bash
cd backend
npm install

# Run automated end-to-end integration test suite
node test_server.js

# Run backend server (Port 53 requires Administrator on Windows or sudo on Linux/macOS)
node server.js
```

### Running the Mobile App
```bash
# In the root directory:
npm install

# Start Metro Bundler
npx expo start --clear
```

> **Mobile API Endpoint:** In `src/api/client.js`, `BASE_URL` is configured. When running on a physical Android device, change `http://localhost:3000` to your machine's LAN IP (e.g. `http://192.168.1.X:3000`) or your Railway deployment URL.

---

## 11. Deployment (Railway)

1. Push the repository to GitHub.
2. Link the repository on [Railway.app](https://railway.app).
3. Set the Root Directory to `backend` (or deploy backend root).
4. Configure Environment Variables: `MONGO_URI`, `UPSTREAM_DNS=8.8.8.8`, `BLOCKLIST_URL`.
5. Railway provides a domain (e.g., `shielddns.railway.app`).
6. **Activate on Android:**
   - `Settings` → `Network & Internet` → `Private DNS` → Select `Private DNS provider hostname` → enter `shielddns.railway.app`.

---

## 12. Zustand Store Reference (`src/store/dnsStore.js`)

| State Field | Type | Description |
|---|---|---|
| `stats` | `Object` | `{ totalBlocked, totalAllowed, dangerousCount, todayBlocked, blocklistSize }` |
| `history` | `Array` | 7-day daily data for Gifted Charts |
| `logs` | `Array` | Last 50 blocked logs with domain, category, isDangerous, timestamp |
| `blacklist` | `Array` | Custom user blacklist items |
| `isBlocking` | `Boolean` | Master toggle state |
| `isLoading` | `Boolean` | Loading indicator state |
| `error` | `String \| null` | Last caught error message |

**Store Actions:**
- `fetchDashboardData()`: Fetches stats, 7-day history, and settings in parallel.
- `fetchLogs()`: Fetches recent blocked logs.
- `fetchBlacklist()`: Fetches custom blacklist.
- `toggleBlocking()`: Optimistically flips switch and calls `POST /api/settings/toggle`.
- `addBlacklistDomain(domain, note)`: Adds custom rule and refreshes store.
- `removeBlacklistDomain(id)`: Deletes custom rule and refreshes store.

---

## 13. Summary for Next Agents

When working on this project:
- Check [PROJECT_RULES.md](file:///c:/Devansh/Projects/DNS-ADblocker/PROJECT_RULES.md) and [PROJECT_CONTEXT.md](file:///c:/Devansh/Projects/DNS-ADblocker/PROJECT_CONTEXT.md) before introducing new patterns or packages.
- Always maintain `< 50ms` DNS lookups by keeping the DNS resolution loop decoupled from synchronous database writes.
- Do not introduce `react-native-reanimated` or enable `newArchEnabled` in Expo without verifying SDK 54 compatibility.
- Ensure all new REST endpoints return the standard `{ data, error }` response envelope.
