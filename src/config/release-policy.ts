export function releasePolicy(mode: unknown) {
  // Unspecified mode preserves existing development previews. Production is explicit.
  const full = mode === undefined || mode === 'full';
  return {
    ads: full || mode === 'ads' || mode === 'monetized',
    newPurchases: full || mode === 'monetized',
    formGuidance: full,
  };
}
