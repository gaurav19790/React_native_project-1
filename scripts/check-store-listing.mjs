import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const base = 'store/google-play/en-IN/';
const listing = JSON.parse(readFileSync(`${base}listing.json`, 'utf8'));
assert.equal(listing.packageName, 'com.gaurav19790.gymcoach');
for (const [field, file, limit] of [
  ['appName', 'title.txt', 30], ['shortDescription', 'short-description.txt', 80],
  ['fullDescription', 'full-description.txt', 4000],
]) {
  const text = listing[field];
  assert.equal(typeof text, 'string');
  assert.ok(text.trim() && Array.from(text).length <= limit, `${field} exceeds ${limit} characters`);
  assert.equal(readFileSync(base + file, 'utf8').replace(/\r\n/g, '\n').trim(), text.trim(), `${file} is out of sync`);
}
const finalDescription = listing.fullDescription + (listing.monetizedSuffixEnabled ? '\n\n' + listing.monetizedDescriptionSuffix : '');
assert.ok(Array.from(finalDescription).length <= 4000);
assert.ok(Array.from(listing.releaseNotes).length <= 500);
console.log(`Play metadata valid: title ${Array.from(listing.appName).length}/30, short ${Array.from(listing.shortDescription).length}/80, full ${Array.from(finalDescription).length}/4000.`);

const release = JSON.parse(readFileSync('store/google-play/release-target.json', 'utf8'));
assert.equal(release.packageName, listing.packageName);
assert.ok(Number.isSafeInteger(release.minimumNextVersionCode) && release.minimumNextVersionCode > release.ownerConfirmedActiveVersionCode);
