// USB-only development bridge. Never deploy this file as a public server.
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync, renameSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { getAuth } from 'firebase-admin/auth';
import { reserveAllowance } from './policy.mjs';
import { scanLedger, verifiedScanMembership } from './scan-allowance.mjs';
const secret = parseEnv(readFileSync(new URL('./.secret.local', import.meta.url), 'utf8'));
if (!secret.GEMINI_API_KEY) throw new Error('Configure the ignored local secret file first.');
const project = 'gymcoach-19790-staging';
process.env.GCLOUD_PROJECT = project;
const web = JSON.parse(readFileSync(new URL('../config/web.json', import.meta.url), 'utf8')).staging;
const { createAIHandler } = await import('./index.mjs');
const users = new Map();
let day = '', global = { count: 0 };
const ledgerFile = new URL('./.scan-usage.local.json', import.meta.url);
let ledgers = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : {};
const handler = createAIHandler({
  enabled: () => 'true', key: () => secret.GEMINI_API_KEY,
  model: () => 'gemini-3.5-flash-lite',
  authenticate: async token => {
    const claims = await getAuth().verifyIdToken(token);
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${web.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }), signal: AbortSignal.timeout(15000) });
    const user = (await response.json()).users?.[0];
    if (!response.ok || !user || user.disabled || user.localId !== claims.uid || Number(user.validSince || 0) > claims.auth_time) throw new Error('AUTH');
    return claims;
  },
  membership: uid => verifiedScanMembership(uid, secret.REVENUECAT_API_KEY, Date.now(), true),
  scanUpdate: async (uid, paid, action, id) => {
    const next = scanLedger(ledgers[uid], paid, Date.now(), action, id);
    if (action !== 'status') {
      const updated = { ...ledgers, [uid]: next.state };
      const temporary = new URL('./.scan-usage.local.json.tmp', import.meta.url);
      writeFileSync(temporary, JSON.stringify(updated), { mode: 0o600 });
      renameSync(temporary, ledgerFile); ledgers = updated;
    }
    return next.allowance;
  },
  reserve: async (uid, { nutrition } = {}) => {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) { day = today; users.clear(); global = { count: 0 }; }
    const identity = `${uid}:${nutrition ? 'food' : 'general'}`;
    const next = reserveAllowance(users.get(identity) ?? { count: 0, lastAt: 0 }, global, Date.now(), nutrition ? 100 : 10, 20);
    users.set(identity, next.user); global = next.global;
  },
});
createServer(async (req, res) => {
  res.set = (name, value) => { res.setHeader(name, value); return res; };
  res.status = code => { res.statusCode = code; return res; };
  res.json = value => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); };
  if (req.url === '/health') { res.json({ ready: true, mode: 'USB staging only' }); return; }
  if (req.url !== '/ai' || req.method !== 'POST') { res.status(404).json({ error: 'Not found.' }); return; }
  try {
    let size = 0; const chunks = [];
    for await (const chunk of req) { size += chunk.length; if (size > 2900000) { res.status(413).json({ error: 'Request too large.' }); return; } chunks.push(chunk); }
    req.body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    await handler(req, res);
  } catch { if (!res.writableEnded) res.status(400).json({ error: 'Invalid test request.' }); }
}).listen(8787, '127.0.0.1', () => console.info('Gemini USB test backend ready on 127.0.0.1:8787. Key/prompts are never logged.'));
