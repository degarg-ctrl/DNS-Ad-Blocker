// backend/test_server.js
const { loadBlocklist, isBlocked, addToBlocklist, removeFromBlocklist, getSize } = require('./utils/blocklist');
const { resolveUpstream } = require('./utils/upstreamResolver');
const { classifyDomain } = require('./utils/threatCategories');
const express = require('express');
const http = require('http');

async function runTests() {
  console.log('=== ShieldDNS Test Suite ===\n');

  // Test 1: Blocklist loading
  console.log('[Test 1] Loading blocklist...');
  await loadBlocklist();
  const size = getSize();
  console.log(`✓ Blocklist loaded with ${size} domains\n`);

  // Test 2: In-memory domain blocking
  console.log('[Test 2] Testing domain matching...');
  const shouldBeBlocked = [
    'doubleclick.net',
    'ads.doubleclick.net',
    'googleadservices.com',
    'pagead2.googlesyndication.com',
    'malware.wicar.org',
    'openphish.com',
  ];
  for (const domain of shouldBeBlocked) {
    const blocked = isBlocked(domain);
    const { category, isDangerous } = classifyDomain(domain);
    console.log(`  ${domain} -> Blocked: ${blocked ? '✓ YES' : '✗ NO'} [${category}${isDangerous ? ' ⚠ DANGEROUS' : ''}]`);
    if (!blocked) throw new Error(`Expected ${domain} to be blocked!`);
  }

  const shouldBeAllowed = [
    'google.com',
    'github.com',
    'cloudflare.com',
    'localhost',
    'test.local',
    'internal.company.internal',
  ];
  for (const domain of shouldBeAllowed) {
    const blocked = isBlocked(domain);
    console.log(`  ${domain} -> Blocked: ${blocked ? '✗ BLOCKED' : '✓ ALLOWED'}`);
    if (blocked) throw new Error(`Expected ${domain} to be allowed!`);
  }
  console.log('✓ In-memory domain filtering passed\n');

  // Test 3: Upstream Resolution
  console.log('[Test 3] Testing upstream DNS resolution...');
  const resA = await resolveUpstream('google.com', 'A');
  if (resA && resA.answers && resA.answers.length > 0) {
    console.log(`✓ Upstream resolved google.com (A) -> ${resA.answers[0].address}`);
  } else {
    throw new Error('Failed to resolve google.com');
  }

  const resNumeric = await resolveUpstream('google.com', 1);
  if (resNumeric && resNumeric.answers && resNumeric.answers.length > 0) {
    console.log(`✓ Upstream resolved numeric type 1 (A) -> ${resNumeric.answers[0].address}`);
  } else {
    throw new Error('Failed to resolve google.com with numeric type');
  }
  console.log('✓ Upstream resolution passed\n');

  // Test 4: Custom Blacklist modification
  console.log('[Test 4] Testing custom dynamic blacklist...');
  const customDomain = 'my-custom-test-ad-network.com';
  console.log(`  Initially blocked: ${isBlocked(customDomain)}`);
  addToBlocklist(customDomain);
  console.log(`  After addToBlocklist: ${isBlocked(customDomain)} (Expected: true)`);
  if (!isBlocked(customDomain)) throw new Error('Custom domain was not blocked!');

  removeFromBlocklist(customDomain);
  console.log(`  After removeFromBlocklist: ${isBlocked(customDomain)} (Expected: false)`);
  if (isBlocked(customDomain)) throw new Error('Custom domain was not unblocked!');
  console.log('✓ Custom blacklist dynamic modifications passed\n');

  // Test 5: REST API endpoints
  console.log('[Test 5] Testing Express REST API endpoints...');
  const app = express();
  app.use(express.json());
  app.use('/api/stats', require('./routes/stats'));
  app.use('/api/blacklist', require('./routes/blacklist'));
  const { router: settingsRouter } = require('./routes/settings');
  app.use('/api/settings', settingsRouter);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3099, resolve));

  const axios = require('axios');
  const client = axios.create({ baseURL: 'http://localhost:3099' });

  // Test settings
  const settingsRes = await client.get('/api/settings');
  console.log('  GET /api/settings:', settingsRes.data);

  const toggleRes = await client.post('/api/settings/toggle');
  console.log('  POST /api/settings/toggle:', toggleRes.data);

  // Toggle back to on
  await client.post('/api/settings/toggle');

  // Test blacklist
  const addRes = await client.post('/api/blacklist', { domain: 'dynamic-test.com', note: 'test rule' });
  console.log('  POST /api/blacklist:', addRes.data);
  if (!isBlocked('dynamic-test.com')) throw new Error('Dynamic test domain not blocked!');

  const listRes = await client.get('/api/blacklist');
  console.log('  GET /api/blacklist count:', listRes.data.data.length);

  const delRes = await client.delete(`/api/blacklist/${addRes.data.data._id}`);
  console.log('  DELETE /api/blacklist:', delRes.data);
  if (isBlocked('dynamic-test.com')) throw new Error('Dynamic test domain still blocked after delete!');

  // Test stats
  const statsRes = await client.get('/api/stats');
  console.log('  GET /api/stats:', statsRes.data);

  const historyRes = await client.get('/api/stats/history');
  console.log('  GET /api/stats/history count:', historyRes.data.data.length);

  const logsRes = await client.get('/api/stats/logs');
  console.log('  GET /api/stats/logs count:', logsRes.data.data.length);

  server.close();
  console.log('\n✓ ALL TESTS PASSED SUCCESSFULLY!');
}

runTests().catch((err) => {
  console.error('\n✗ Test failed:', err);
  process.exit(1);
});
