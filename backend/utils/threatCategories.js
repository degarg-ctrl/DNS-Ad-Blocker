// backend/utils/threatCategories.js
// Maps known domains to threat categories.
// Domains not in any map → category: 'ads', isDangerous: false

const MALWARE_DOMAINS = new Set([
  'malware.wicar.org', 'eicar.org', 'ramnit.com', 'citadel-command.com',
  'zbot.net', 'blackenergy.net', 'conficker.net', 'wannacry.net',
  'gozi.net', 'dridex.net', 'emotet.net', 'trickbot.org',
]);

const PHISHING_DOMAINS = new Set([
  'phishing-test.com', 'openphish.com', 'phishtank.com',
  'secure-paypal-login.com', 'appleid-verify.com', 'amazon-secure-login.net',
  'microsoft-verify.net', 'google-security-alert.com',
]);

const CRYPTOMINING_DOMAINS = new Set([
  'coinhive.com', 'minero.cc', 'webminepool.com', 'cryptoloot.pro',
  'coinblind.com', 'monerominer.rocks', 'ppoi.org', 'authedmine.com',
  'jsecoin.com', 'crypto-loot.org',
]);

const TRACKING_DOMAINS = new Set([
  'doubleclick.net', 'googleadservices.com', 'googlesyndication.com',
  'facebook.com', 'connect.facebook.net', 'analytics.google.com',
  'hotjar.com', 'mouseflow.com', 'fullstory.com', 'segment.io',
  'mixpanel.com', 'amplitude.com', 'heap.io', 'intercom.io',
  'quantserve.com', 'scorecardresearch.com', 'omtrdc.net',
]);

const GAMBLING_DOMAINS = new Set([
  'bet365.com', 'pokerstars.com', 'draftkings.com', 'fanduel.com',
]);

const ADULT_DOMAINS = new Set([
  // populated from public blocklists in production
]);

/**
 * Returns { category, isDangerous } for a given domain.
 * Checks subdomains by stripping leading labels.
 */
function classifyDomain(domain) {
  const d = domain.toLowerCase().replace(/\.$/, '');

  // Check exact match first, then parent domain
  const candidates = [d];
  const parts = d.split('.');
  if (parts.length > 2) candidates.push(parts.slice(-2).join('.'));

  for (const candidate of candidates) {
    if (MALWARE_DOMAINS.has(candidate))      return { category: 'malware',      isDangerous: true  };
    if (PHISHING_DOMAINS.has(candidate))     return { category: 'phishing',     isDangerous: true  };
    if (CRYPTOMINING_DOMAINS.has(candidate)) return { category: 'cryptomining', isDangerous: true  };
    if (TRACKING_DOMAINS.has(candidate))     return { category: 'tracking',     isDangerous: false };
    if (GAMBLING_DOMAINS.has(candidate))     return { category: 'gambling',     isDangerous: false };
    if (ADULT_DOMAINS.has(candidate))        return { category: 'adult',        isDangerous: false };
  }

  return { category: 'ads', isDangerous: false };
}

module.exports = { classifyDomain };
