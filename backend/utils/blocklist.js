// backend/utils/blocklist.js
const axios = require('axios');
const CustomBlacklist = require('../models/CustomBlacklist');

// In-memory Set — O(1) lookup per DNS query. Never query MongoDB per request.
let blockSet = new Set();
let isLoaded = false;

const BLOCKLIST_URL = process.env.BLOCKLIST_URL ||
  'https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts';

// Reserved domains that must never be blocked
const NEVER_BLOCK = new Set(['localhost', 'local', 'internal', 'localdomain']);

function shouldNeverBlock(domain) {
  if (!domain) return true;
  const d = domain.toLowerCase();
  if (NEVER_BLOCK.has(d)) return true;
  if (d.endsWith('.local') || d.endsWith('.internal') || d.endsWith('.localdomain')) return true;
  return false;
}

/**
 * Parses a StevenBlack hosts file line into a domain or null.
 * Format: "0.0.0.0 doubleclick.net" or "127.0.0.1 doubleclick.net"
 */
function parseLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const parts = trimmed.split(/\s+/);
  if (parts.length < 2) return null;
  if (parts[0] !== '0.0.0.0' && parts[0] !== '127.0.0.1') return null;
  const domain = parts[1].toLowerCase();
  if (domain === 'localhost' || domain === '0.0.0.0') return null;
  return domain;
}

// Default core ad/tracker domains as an offline fallback
const DEFAULT_FALLBACK_DOMAINS = [
  'doubleclick.net',
  'googleadservices.com',
  'googlesyndication.com',
  'adservice.google.com',
  'pagead2.googlesyndication.com',
  'adnxs.com',
  'advertising.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'scorecardresearch.com',
  'quantserve.com',
  'malware.wicar.org',
  'eicar.org',
  'phishing-test.com',
  'openphish.com',
  'coinhive.com',
];

async function loadBlocklist() {
  console.log('[Blocklist] Fetching StevenBlack hosts list...');
  const newSet = new Set();

  try {
    const { data } = await axios.get(BLOCKLIST_URL, { timeout: 30000, responseType: 'text' });
    const lines = data.split('\n');
    for (const line of lines) {
      const domain = parseLine(line);
      if (domain) newSet.add(domain);
    }
    console.log(`[Blocklist] Loaded ${newSet.size} domains from StevenBlack`);
  } catch (err) {
    console.error('[Blocklist] Failed to fetch StevenBlack list:', err.message);
    console.warn('[Blocklist] Seeding with core fallback blocklist');
    for (const domain of DEFAULT_FALLBACK_DOMAINS) {
      newSet.add(domain);
    }
  }

  // Merge custom blacklist from MongoDB if connected
  const mongoose = require('mongoose');
  if (mongoose.connection.readyState === 1) {
    try {
      const custom = await CustomBlacklist.find({}, 'domain');
      for (const entry of custom) newSet.add(entry.domain.toLowerCase());
      console.log(`[Blocklist] Merged ${custom.length} custom domains`);
    } catch (err) {
      console.warn('[Blocklist] Could not load custom blacklist:', err.message);
    }
  }

  blockSet = newSet;
  isLoaded = true;
  console.log(`[Blocklist] Ready — ${blockSet.size} total blocked domains`);
}

function isBlocked(domain) {
  if (!isLoaded) return false;
  if (shouldNeverBlock(domain)) return false;
  const d = domain.toLowerCase().replace(/\.$/, '');
  if (blockSet.has(d)) return true;

  // Check parent domain (e.g. sub.ads.com → ads.com)
  const parts = d.split('.');
  if (parts.length > 2) {
    const parent = parts.slice(-2).join('.');
    if (blockSet.has(parent)) return true;
  }

  // Block known dangerous malware/phishing/cryptomining domains
  try {
    const { classifyDomain } = require('./threatCategories');
    if (classifyDomain(d).isDangerous) return true;
  } catch {}

  return false;
}

function addToBlocklist(domain) {
  blockSet.add(domain.toLowerCase());
}

function removeFromBlocklist(domain) {
  blockSet.delete(domain.toLowerCase());
}

function getSize() {
  return blockSet.size;
}

module.exports = { loadBlocklist, isBlocked, addToBlocklist, removeFromBlocklist, getSize };
