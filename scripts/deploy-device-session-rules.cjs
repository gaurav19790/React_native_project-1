// Uses the existing Firebase CLI login; never prints credentials or changes billing.
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve('artifacts/firebase-cli-cache/_npx/ba4f1959e38407b5/node_modules/firebase-tools/lib');
const auth = require(path.join(root, 'auth'));
const { requireAuth } = require(path.join(root, 'requireAuth'));
const rules = require(path.join(root, 'gcp/rules'));
(async () => {
  const project = process.argv[2];
  const projects = { 'gymcoach-19790-staging': 'firebase/config/foundation.google-services.json', 'gymcoach-19790-prod': 'firebase/config/production.google-services.json' };
  if (!projects[project]) throw Error('Expected a GymCoach Firebase project.');
  const projectNumber = JSON.parse(fs.readFileSync(projects[project])).project_info.project_number;
  const options = { project, nonInteractive: true };
  auth.setActiveAccount(options, auth.getGlobalDefaultAccount());
  await requireAuth(options, true);
  const previous = (await rules.listAllReleases(project)).find(r => r.name.endsWith('/cloud.firestore'));
  if (!previous) throw Error('Existing default Firestore rules release missing.');
  const prefix = `artifacts/qa/${project}-device-session`;
  fs.writeFileSync(prefix + '-rollback.json', JSON.stringify({ project, previous, files: await rules.getRulesetContent(previous.rulesetName) }, null, 2));
  const content = fs.readFileSync('firebase/firestore.customer.rules', 'utf8');
  const result = await rules.createRuleset(project, [{ name: 'firestore.rules', content }], `firestore.googleapis.com/projects/${projectNumber}/databases/(default)`);
  await rules.updateOrCreateRelease(project, result, 'cloud.firestore');
  const current = (await rules.listAllReleases(project)).find(r => r.name.endsWith('/cloud.firestore'));
  if (!(await rules.getRulesetContent(current.rulesetName)).some(f => f.content === content)) throw Error('Released source mismatch.');
  const report = { project, verified: true, billingChanged: false, ruleset: current.rulesetName, checkedAt: new Date().toISOString() };
  fs.writeFileSync(prefix + '-deployment.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
})().catch(error => { console.error('Rules deployment failed:', error.status ?? error.message); process.exitCode = 1; });
