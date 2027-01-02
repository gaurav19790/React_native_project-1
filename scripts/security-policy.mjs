// Report categories and locations only. Never print matched credentials.
export function forbiddenRepositoryPath(filename) {
  const path = filename.replaceAll('\\', '/');
  return /(^|\/)(credentials|node_modules|artifacts|\.firebase)\//i.test(path) ||
    /(^|\/)(\.secret\.local|\.scan-usage\.local\.json(?:\.tmp)?|\.tester-accounts\.local\.json)$/i.test(path) ||
    /(^|\/)\.env(?:\..+)?$/i.test(path) && !path.endsWith('.env.example') ||
    /(?:\.jks|\.keystore|\.p12|\.p8|\.pem|\.key)$/i.test(path) ||
    /(^|\/)(credentials\.json|[^/]*service[-_]?account[^/]*\.json|[^/]*adminsdk[^/]*\.json)$/i.test(path);
}

export function credentialFindings(content) {
  const patterns = [
    ['Private key', /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
    ['RevenueCat secret', /\bsk_[A-Za-z0-9]{24,}\b/],
    ['AI provider secret', /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{24,}/],
    ['Google AI secret', /\bAQ\.[A-Za-z0-9_-]{35,}/],
    ['Supabase server secret', /\bsb_secret_[A-Za-z0-9_-]{20,}/],
    ['Google OAuth secret', /\bGOCSPX-[A-Za-z0-9_-]{20,}/],
    ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
    ['Service account credentials', /"type"\s*:\s*"service_account"/],
  ];
  return content.split(/\r?\n/).flatMap((line, i) =>
    patterns.filter(([, pattern]) => pattern.test(line)).map(([category]) => ({ category, line: i + 1 })),
  );
}
