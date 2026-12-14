import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { credentialFindings, forbiddenRepositoryPath } from './security-policy.mjs';

const paths = [...new Set(execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
  { encoding: 'utf8' }).split('\0').filter(Boolean))];
const problems = [];
for (const path of paths) {
  if (forbiddenRepositoryPath(path)) problems.push(`${path}: forbidden repository path`);
  let bytes;
  try { bytes = readFileSync(path); } catch { continue; }
  // Binary documents and images need separate review; never dump their contents.
  if (bytes.includes(0)) continue;
  for (const finding of credentialFindings(bytes.toString('utf8')))
    problems.push(`${path}:${finding.line}: ${finding.category}`);
}
if (problems.length) {
  console.error('Repository security check failed. Credential values are redacted.');
  problems.forEach((problem) => console.error(problem));
  process.exitCode = 1;
} else console.log(`Repository security check passed (${paths.length} tracked or proposed files).`);
