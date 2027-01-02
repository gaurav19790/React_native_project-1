export function localPreviewAllowed(platform: string, staging: boolean, enabled?: string) {
  return platform === 'web' && staging && enabled === 'true';
}
