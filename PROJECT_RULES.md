# PROJECT_RULES.md — DNS Blocker
**Project:** ShieldDNS — Android DNS Ad Blocker  
**Type:** Node.js DNS Server + Express REST API + React Native (Expo SDK 54)  
**Version:** 1.0 | **Last Updated:** 2026-05-23  
**Extends:** AGENT_RULES.md (must be loaded alongside this file)

---

## 1. PROJECT OVERVIEW

**What it is:** A custom DNS server that blocks ad/tracking/malware domains at the DNS level, with a React Native control panel app.  
**Platform:** Android only (uses Android Private DNS / DNS-over-TLS).  
**Deployment:** Backend on Railway (free tier). Frontend is Expo Go during dev, bare APK for production.  
**Core mechanism:** Android's Private DNS setting points to our Railway hostname → every DNS query goes through our server → blocked domains get NXDOMAIN → all other queries forwarded to 8.8.8.8.

---

## 2. TECH STACK

| Layer | Technology | Version | Notes |
|---|---|---|---|
| DNS server | dns2 (Node.js) | ^2.1.0 | Handles UDP/TCP DNS queries |
| REST API | Express | ^4.21.2 | Stats, blacklist CRUD, toggle |
| Database | MongoDB Atlas | free tier | Via Mongoose |
| Blocklist source | StevenBlack hosts | fetched on boot | 170k+ domains |
| Frontend | React Native Expo | SDK 54 / RN 0.81 | Android only |
| State | Zustand | ^5.0.3 | Single store |
| Navigation | React Navigation | v7 | Bottom tabs |
| HTTP client | Axios | ^1.x | Single instance |
| Charts | react-native-gifted-charts | ^1.4.x | Hermes-safe |
| Deployment | Railway | — | Free tier, public hostname |

**Hard constraints (learned from ExpenseTracker):**
- `newArchEnabled: false` in app.json — mandatory
- No react-native-reanimated, no react-native-gesture-handler
- AsyncStorage pinned to `2.2.0` — do NOT upgrade
- babel-preset-expo in devDependencies ONLY
- metro.config.js must extend expo/metro-config explicitly
- react-native-svg must be explicitly installed (peer dep of gifted-charts)
- expo-font must be explicitly installed (peer dep of vector-icons)

---

## 3. PROJECT STRUCTURE

```
DNSBlocker/
├── PROJECT_RULES.md
├── AGENT_RULES.md
├── App.js                          ← Entry point only, no gesture-handler import
├── app.json                        ← newArchEnabled: false
├── babel.config.js                 ← babel-preset-expo only, NO reanimated plugin
├── metro.config.js                 ← extends expo/metro-config (mandatory)
├── package.json
│
├── backend/
│   ├── server.js                   ← DNS server + Express app + MongoDB connect
│   ├── .env.example
│   ├── package.json
│   ├── models/
│   │   ├── BlockLog.js             ← domain, timestamp, category, isDangerous
│   │   ├── CustomBlacklist.js      ← domain, addedAt, note
│   │   └── Stats.js                ← date, totalBlocked, totalAllowed, topDomains[]
│   ├── routes/
│   │   ├── stats.js                ← GET /api/stats, GET /api/stats/top-domains
│   │   ├── blacklist.js            ← GET/POST/DELETE /api/blacklist
│   │   └── settings.js             ← GET/POST /api/settings (toggle on/off)
│   └── utils/
│       ├── blocklist.js            ← loads StevenBlack hosts, builds in-memory Set
│       ├── threatCategories.js     ← domain → category/threat tag map
│       └── upstreamResolver.js     ← forwards allowed queries to 8.8.8.8
│
└── src/
    ├── api/client.js               ← Axios instance, base URL = Railway hostname
    ├── store/dnsStore.js           ← { stats, blacklist, isBlocking, actions }
    ├── navigation/AppNavigator.js  ← Bottom tabs: Dashboard / Logs / Blacklist
    ├── constants/
    │   ├── colors.js
    │   └── threatColors.js         ← color per threat category
    ├── screens/
    │   ├── DashboardScreen.js      ← toggle + counter cards + chart
    │   ├── LogsScreen.js           ← recent blocked domains list
    │   └── BlacklistScreen.js      ← custom blacklist CRUD
    └── components/
        ├── BlockToggle.js          ← large on/off switch
        ├── StatCard.js             ← single metric card
        ├── DomainRow.js            ← one blocked domain entry with threat badge
        ├── ThreatBadge.js          ← colored pill: ads / malware / tracking / phishing
        ├── TopDomainsChart.js      ← gifted-charts bar chart
        └── ui/
            ├── SkeletonCard.js
            └── EmptyState.js
```

---

## 4. DOMAIN RULES

### 4.1 DNS Server Rules
- DNS server listens on UDP port 53 AND TCP port 53.
- Blocked domains → respond with NXDOMAIN (rcode 3). Never return 0.0.0.0.
- Allowed domains → forward to `8.8.8.8` upstream, return real answer.
- Blocking can be toggled via a settings document in MongoDB. Server reads this flag per query.
- All blocked queries → write to `block_logs` collection asynchronously (never block the DNS response waiting for DB write).
- DNS response time target: < 50ms for blocked domains, < upstream latency for allowed.

### 4.2 Blocklist Rules
- Primary blocklist: StevenBlack unified hosts list fetched from GitHub on server boot.
- Blocklist is stored in memory as a `Set<string>` for O(1) lookup — never query MongoDB per DNS request.
- Custom blacklist from MongoDB is merged into the in-memory Set on boot and on every POST/DELETE to `/api/blacklist`.
- Blocklist reload endpoint: `POST /api/settings/reload` — re-fetches StevenBlack + re-merges custom list.
- Never block: `localhost`, `*.local`, `*.internal` — these are reserved and must always resolve.

### 4.3 Threat Category Rules
Valid threat categories:
```
ads | tracking | malware | phishing | gambling | adult | cryptomining | other
```
- Category is determined by matching domain against `utils/threatCategories.js` category maps.
- `isDangerous: true` when category is `malware`, `phishing`, or `cryptomining`.
- Domains in StevenBlack but not in any category map → category: `ads`, isDangerous: false.
- Custom blacklist entries → category: `custom`, isDangerous: false (unless user specifies).

### 4.4 Stats Rules
- Stats are aggregated daily in the `stats` collection (one document per date).
- `totalBlocked` and `totalAllowed` increment via MongoDB `$inc` — never read-modify-write.
- `topDomains` is an array of `{ domain, count }` — updated via `$push` + `$slice` to keep top 10.
- Stats API returns last 7 days of documents for the chart.

### 4.5 API Response Envelope
All endpoints use the same format (same as ExpenseTracker):
```json
{ "data": ..., "error": null }
{ "data": null, "error": "message" }
```

---

## 5. FEATURE SCOPE

### In scope
- [ ] DNS server blocks domains from StevenBlack hosts list
- [ ] Custom blacklist: add/remove domains via app
- [ ] Block toggle: pause/resume blocking from app
- [ ] Dashboard: total blocked today, total blocked all-time, dangerous count
- [ ] Logs screen: last 50 blocked domains with timestamp + threat badge
- [ ] Dangerous domain tagging (malware, phishing, cryptomining highlighted in red)
- [ ] Top blocked domains bar chart (last 7 days)
- [ ] Android Private DNS setup instructions screen

### Out of scope
- iOS support
- DNS-over-HTTPS (DoH) — DoT only via Railway TLS termination
- Per-app blocking (requires root/VPN API)
- Real-time push notifications for dangerous domains
- User accounts / multi-device
- Whitelist (allowlist) — only blacklist for now

---

## 6. DEPLOYMENT

**Railway setup:**
1. Push backend to GitHub
2. New Railway project → deploy from repo
3. Set env vars: `MONGO_URI`, `PORT` (Railway sets this automatically)
4. Railway gives you a hostname like `shielddns.railway.app`
5. Android Private DNS setting: enter `shielddns.railway.app`

**Railway free tier note:** Server may sleep after inactivity. For always-on DNS, upgrade to hobby plan ($5/mo) or use Render with a cron ping to prevent sleep.

**Backend `.env`:**
```
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/shielddns
PORT=3000
UPSTREAM_DNS=8.8.8.8
BLOCKLIST_URL=https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts
```

---

## 7. KNOWN DECISIONS

| Decision | Choice | Reason |
|---|---|---|
| In-memory Set for blocklist | `Set<string>` loaded on boot | DNS queries need < 50ms response — no DB round-trip per query |
| StevenBlack hosts | Primary blocklist source | 170k+ domains, well-maintained, single file fetch |
| NXDOMAIN response | Not 0.0.0.0 | NXDOMAIN is the correct RFC response for non-existent domains |
| Async DB writes | Fire-and-forget log writes | Never delay DNS response waiting for MongoDB |
| Railway deployment | Over Render | Railway has simpler DNS/port config for UDP — Render is TCP-only |
| newArchEnabled: false | Matches ExpenseTracker fix | Prevents URL protocol getter crash on Android |
| No reanimated | Removed entirely | Conflicts with SDK 54 — not needed for this UI |

---

## 8. CURRENT SESSION GOAL

**Active goal:** Build the Node.js DNS server + Express REST API backend.  
**Exit condition:** Server boots, loads StevenBlack blocklist, responds NXDOMAIN to `doubleclick.net`, forwards `google.com` correctly. All three REST route files exist.  
**Files expected to change:**
- `backend/server.js` (create)
- `backend/models/BlockLog.js` (create)
- `backend/models/CustomBlacklist.js` (create)
- `backend/models/Stats.js` (create)
- `backend/routes/stats.js` (create)
- `backend/routes/blacklist.js` (create)
- `backend/routes/settings.js` (create)
- `backend/utils/blocklist.js` (create)
- `backend/utils/threatCategories.js` (create)
- `backend/utils/upstreamResolver.js` (create)
- `backend/.env.example` (create)
- `backend/package.json` (create)
- `docs/CHANGELOG.md` (create)
