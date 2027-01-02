import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'docs/legal/site');
await mkdir(output, { recursive: true });
const updated = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'long', day: 'numeric' });
const retention = '<p>Fitness records remain while your account is active, until you change or delete them. After successful in-app account deletion, the cloud fitness snapshot and authentication account are removed; deletion requests sent to support are handled within 30 days. The current release does not automatically expire minimal deletion-prevention and device-session security records. These remain until an authorized operator reviews and removes them when they are no longer needed to prevent unauthorized or stale-session access. They are not used to personalize ads.</p><p>Support correspondence remains in the support inbox until manually deleted. Contact support to request its deletion or a review of remaining security records. Technical logs and records held independently by Google, RevenueCat or payment providers follow their policies and settings; provider requests are handled where GymCoach can act on your behalf. Copies you export or keep on other devices remain under your control. Do not assume that account deletion also cancels a store subscription or removes every provider record automatically.</p>';
const styles = ':root{color-scheme:light dark;font:17px/1.65 system-ui,sans-serif;background:#f5f6f2;color:#152019}body{max-width:850px;margin:0 auto;padding:28px 22px 64px}nav{display:flex;flex-wrap:wrap;gap:18px;border-bottom:1px solid #a5b096;padding-bottom:18px}a{color:#345620;text-underline-offset:3px}h1{font-size:clamp(27px,5vw,38px);line-height:1.2}h2{font-size:23px;margin-top:30px}footer{border-top:1px solid #a5b096;margin-top:38px;padding-top:18px}.updated{font-size:14px;color:#52604e}@media(prefers-color-scheme:dark){:root{background:#101611;color:#f1f6ee}a{color:#c7ed81}.updated{color:#b5c4b1}}';
function page(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="GymCoach legal and support information"><title>${title} | GymCoach</title><style>${styles}</style></head><body><nav aria-label="GymCoach information"><a href="/">GymCoach</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/delete-account.html">Delete account</a></nav><p class="updated">Last updated: ${updated}</p><main>${body}</main><footer>Operated by Gaurav Singh · <a href="mailto:gauravlaunchroom@gmail.com">gauravlaunchroom@gmail.com</a><br>Android application: com.gaurav19790.gymcoach</footer></body></html>`;
}
const definitions = [
  ['privacy', 'gymcoach-privacy-draft.html', 'GymCoach Privacy Policy'],
  ['terms', 'gymcoach-terms-draft.html', 'GymCoach Terms and Subscription Information'],
  ['delete-account', 'gymcoach-account-deletion-draft.html', 'Delete your GymCoach account and data'],
];
for (const [name, source, title] of definitions) {
  let body = (await readFile(join(root, 'docs/legal', source), 'utf8')).replace(/<!--[\s\S]*?-->/g, '').trim();
  body = body.replace('This draft describes the proposed Firebase release.', 'This policy describes the GymCoach Android release.');
  body = body.replace("Local demonstration data stays on the device unless explicitly imported. ", '');
  if (name === 'privacy') {
    body = body.replace(/<p>Deleting your account does not cancel Google Play renewal\.[\s\S]*?<\/p>/, retention);
  } else if (name === 'delete-account') {
    body = body.replace(/<p>In-app deletion does not automatically erase RevenueCat or Google Play records\.[\s\S]*?<\/p>/, '<p>In-app deletion does not automatically erase RevenueCat or Google Play records. Support handles applicable provider-deletion requests; payment providers may retain financial records under their policies.</p>' + retention);
  }
  if (!body.includes(`<h1>${title}</h1>`) || !body.includes('com.gaurav19790.gymcoach') || /TODO|must specify|Before publication|This draft describes/.test(body)) {
    throw new Error(`Unresolved policy content in ${source}; nothing was deployed.`);
  }
  await writeFile(join(output, `${name}.html`), page(title, body));
}
await writeFile(join(output, 'index.html'), page('GymCoach support', '<h1>GymCoach support</h1><p>Workout logging, exercise references and nutrition tracking for your fitness routine.</p><p>Review our privacy policy, subscription terms or account-deletion instructions using the links above. For account and subscription help, email <a href="mailto:gauravlaunchroom@gmail.com">gauravlaunchroom@gmail.com</a>.</p>'));
const publisher = await readFile(join(root, 'public/app-ads.txt'), 'utf8');
if (!publisher.includes('pub-1350477690991328')) throw new Error('Unexpected app-ads publisher');
await writeFile(join(output, 'app-ads.txt'), publisher);
console.log('Prepared local policy/support pages and app-ads.txt in docs/legal/site. Not deployed or published. Owner review is required.');
