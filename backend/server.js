// backend/server.js
require('dotenv').config();
const dns2      = require('dns2');
const express   = require('express');
const cors      = require('cors');
const mongoose  = require('mongoose');

const { loadBlocklist, isBlocked, getSize } = require('./utils/blocklist');
const { resolveUpstream }             = require('./utils/upstreamResolver');
const { classifyDomain }              = require('./utils/threatCategories');
const BlockLog                        = require('./models/BlockLog');
const Stats                           = require('./models/Stats');
const statsRouter                     = require('./routes/stats');
const blacklistRouter                 = require('./routes/blacklist');
const { router: settingsRouter, isBlockingEnabled } = require('./routes/settings');

const DNS_PORT  = parseInt(process.env.DNS_PORT || '53', 10);
const HTTP_PORT = parseInt(process.env.PORT || '3000', 10);

// ── Stats helper ──────────────────────────────────────────────────────────────
// Fire-and-forget — never awaited in the DNS handler to keep response times low
async function recordBlock(domain, category, isDangerous) {
  if (mongoose.connection.readyState !== 1) return;
  const today = new Date().toISOString().split('T')[0];
  try {
    await Promise.all([
      BlockLog.create({ domain, category, isDangerous }),
      Stats.findOneAndUpdate(
        { date: today },
        {
          $inc: {
            totalBlocked:   1,
            dangerousCount: isDangerous ? 1 : 0,
          },
          $push: {
            topDomains: {
              $each:  [{ domain, count: 1 }],
              $slice: -50,
            },
          },
        },
        { upsert: true }
      ),
    ]);
  } catch (err) {
    console.error('[Stats] Write error:', err.message);
  }
}

async function recordAllow() {
  if (mongoose.connection.readyState !== 1) return;
  const today = new Date().toISOString().split('T')[0];
  try {
    await Stats.findOneAndUpdate(
      { date: today },
      { $inc: { totalAllowed: 1 } },
      { upsert: true }
    );
  } catch {}
}

// ── DNS Server ────────────────────────────────────────────────────────────────
const dnsServer = dns2.createServer({
  udp: true,
  tcp: true,
  handle: async (request, send) => {
    const response = dns2.Packet.createResponseFromRequest(request);
    const [question] = request.questions || [];

    if (!question) { send(response); return; }

    const domain = question.name.toLowerCase();

    if (isBlockingEnabled() && isBlocked(domain)) {
      // Blocked — return NXDOMAIN
      response.header.rcode = 3; // NXDOMAIN
      send(response);

      // Async log — do not await
      const { category, isDangerous } = classifyDomain(domain);
      recordBlock(domain, category, isDangerous);
      console.log(`[DNS] BLOCKED  ${domain} [${category}${isDangerous ? ' ⚠' : ''}]`);
      return;
    }

    // Allowed — forward upstream
    const upstream = await resolveUpstream(question.name, question.type);
    if (upstream) {
      if (upstream.answers) response.answers = upstream.answers;
      if (upstream.authorities) response.authorities = upstream.authorities;
      if (upstream.header && upstream.header.rcode !== undefined) {
        response.header.rcode = upstream.header.rcode;
      }
    }
    send(response);
    recordAllow(); // async, no await
  },
});

// ── Express REST API ───────────────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/stats',     statsRouter);
app.use('/api/blacklist', blacklistRouter);
app.use('/api/settings',  settingsRouter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    blocklistSize: getSize(),
    dbConnected: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString(),
  });
});

app.use((_req, res) => res.status(404).json({ data: null, error: 'Not found' }));
app.use((err, _req, res, _next) => {
  console.error('[Express Error]', err.message);
  res.status(500).json({ data: null, error: 'Internal server error' });
});

// ── Boot sequence ─────────────────────────────────────────────────────────────
async function boot() {
  // 1. Connect to MongoDB if MONGO_URI provided
  if (process.env.MONGO_URI) {
    try {
      console.log('[DB] Connecting to MongoDB...');
      await mongoose.connect(process.env.MONGO_URI);
      console.log('[DB] Connected');
    } catch (err) {
      console.error('[DB] Connection failed:', err.message);
      console.warn('[DB] Continuing in in-memory mode without MongoDB persistence');
    }
  } else {
    console.warn('[DB] MONGO_URI not configured. Running in in-memory mode.');
  }

  // 2. Load blocklist into memory
  await loadBlocklist();

  // 3. Start DNS server (port 53 requires root/admin on Linux/macOS)
  try {
    dnsServer.listen({ udp: DNS_PORT, tcp: DNS_PORT });
    console.log(`[DNS] Server listening on port ${DNS_PORT} (UDP + TCP)`);
  } catch (err) {
    console.error(`[DNS] Failed to bind port ${DNS_PORT}:`, err.message);
  }

  // 4. Start Express REST API
  app.listen(HTTP_PORT, () => {
    console.log(`[API] REST API listening on port ${HTTP_PORT}`);
    console.log(`[API] Health: http://localhost:${HTTP_PORT}/api/health`);
  });
}

boot().catch((err) => {
  console.error('[Boot] Fatal error:', err.message);
  process.exit(1);
});
