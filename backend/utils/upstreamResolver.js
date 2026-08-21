// backend/utils/upstreamResolver.js
const DNS = require('dns2');

const UPSTREAM = process.env.UPSTREAM_DNS || '8.8.8.8';
const dns = new DNS({ nameServers: [UPSTREAM], timeout: 5000 });

// Map numeric DNS question types (e.g. 1 -> 'A', 28 -> 'AAAA') to string names for dns2
const TYPE_MAP = Object.fromEntries(
  Object.entries(DNS.Packet.TYPE).map(([k, v]) => [v, k])
);

/**
 * Forwards a DNS request to the upstream resolver.
 * Returns the upstream response or null on failure.
 */
async function resolveUpstream(name, type) {
  try {
    const typeStr = typeof type === 'number' ? (TYPE_MAP[type] || 'A') : (type || 'A');
    const response = await dns.resolve(name, typeStr);
    return response;
  } catch (err) {
    if (!err.message?.includes('NXDOMAIN') && !err.message?.includes('NODATA')) {
      console.error(`[Upstream] Failed to resolve ${name} (${type}):`, err.message);
    }
    return null;
  }
}

module.exports = { resolveUpstream };
