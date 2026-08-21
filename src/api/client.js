// src/api/client.js
import axios from 'axios';

// Replace with your Railway deployment URL before going live.
// During local dev: use your machine's local IP e.g. 'http://192.168.1.x:3000'
const BASE_URL = 'http://localhost:3000';

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

export const statsAPI = {
  getStats:   () => client.get('/api/stats'),
  getHistory: () => client.get('/api/stats/history'),
  getLogs:    () => client.get('/api/stats/logs'),
};

export const blacklistAPI = {
  getAll:  ()              => client.get('/api/blacklist'),
  add:     (domain, note)  => client.post('/api/blacklist', { domain, note }),
  remove:  (id)            => client.delete(`/api/blacklist/${id}`),
};

export const settingsAPI = {
  get:    () => client.get('/api/settings'),
  toggle: () => client.post('/api/settings/toggle'),
  reload: () => client.post('/api/settings/reload'),
};
