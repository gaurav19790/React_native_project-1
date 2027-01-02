// Privileged operator tool. Never import this file from the mobile application.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(new URL('../firebase/ai-functions/package.json', import.meta.url));
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const args = process.argv.slice(2);
const option = name => args[args.indexOf(name) + 1];
const project = args.includes('--project') ? option('--project') : '';
const file = args.includes('--emails-file') ? option('--emails-file') : '';
if (!['gymcoach-19790-staging', 'gymcoach-19790-prod'].includes(project) || !file)
  throw new Error('Use --project gymcoach-19790-staging|gymcoach-19790-prod --emails-file path. Default is read-only; add --apply to save.');
const input = JSON.parse(readFileSync(file, 'utf8'));
if (!Array.isArray(input) || input.length < 1 || input.length > 5 || input.some(email => typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)))
  throw new Error('The local file must contain an array of one to five email addresses.');
const emails = [...new Set(input.map(email => email.trim().toLowerCase()))];
const auth = getAuth(initializeApp({ projectId: project, credential: applicationDefault() }));
// Resolve all accounts before changing any. Accounts must already exist and be verified.
const users = await Promise.all(emails.map(email => auth.getUserByEmail(email)));
if (users.some(user => user.disabled || !user.emailVerified)) throw new Error('Every designated account must be enabled and email-verified first.');
const revoke = args.includes('--revoke');
for (const user of users) {
  const claims = { ...user.customClaims };
  if (revoke) { delete claims.gymcoachTester; delete claims.gymcoachTesterUntil; }
  else { claims.gymcoachTester = true; delete claims.gymcoachTesterUntil; }
  if (args.includes('--apply')) await auth.setCustomUserClaims(user.uid, claims);
  console.log(JSON.stringify({ project, uid: user.uid, action: revoke ? 'revoke tester' : 'grant tester', applied: args.includes('--apply') }));
}
console.log('Refresh the Firebase ID token or sign in again for changed claims. No subscription or other user data was modified.');
