export function foundationProbeEnabled(value: unknown) {
  const config = value as { probe?: unknown; environment?: unknown; projectId?: unknown } | undefined;
  return config?.probe === true && config.environment === 'staging' &&
    config.projectId === 'gymcoach-19790-staging';
}
export function sandboxUiEnabled(value: unknown) {
  const config = value as { sandboxUI?: unknown; environment?: unknown; projectId?: unknown } | undefined;
  return config?.sandboxUI === true && config.environment === 'staging' &&
    config.projectId === 'gymcoach-19790-staging';
}
export function stagingAppEnabled(value: unknown) {
  const config = value as { stagingApp?: unknown; environment?: unknown; projectId?: unknown } | undefined;
  return config?.stagingApp === true && config.environment === 'staging' &&
    config.projectId === 'gymcoach-19790-staging';
}
export function stagingControlsEnabled(value: unknown, setting: unknown) {
  return setting === 'true' && stagingAppEnabled(value);
}
