export type AnalyticsConsentState = { enabled: boolean; choice: boolean | null };

export function createAnalyticsConsentController(deps: {
  read: () => Promise<string | null>;
  configure: (enabled: boolean, persistChoice: boolean) => Promise<boolean>;
}) {
  return {
    async restore(): Promise<AnalyticsConsentState> {
      const raw = await deps.read().catch(() => null);
      const choice = raw === 'true' ? true : raw === 'false' ? false : null;
      // Starting with collection off is not a user decision. Do not persist a
      // denial or reset the SDK's identifiers every time the app starts.
      const enabled = await deps.configure(choice === true, false);
      return { enabled, choice };
    },
    async choose(enabled: boolean): Promise<boolean> {
      if (typeof enabled !== 'boolean') throw new Error('Choose whether to share usage analytics.');
      return deps.configure(enabled, true);
    },
  };
}
