// Ask UMP itself after an update error. Never infer eligibility from an app
// preference or a saved consent string: only the SDK's canRequestAds permits ads.
export async function gatherAdsConsent<T extends { canRequestAds: boolean }>(
  gather: () => Promise<T>,
  readSdkInfo: () => Promise<T>,
): Promise<T> {
  try { return await gather(); }
  catch (error) {
    try {
      const info = await readSdkInfo();
      if (info.canRequestAds) return info;
    } catch { /* Preserve the original consent failure, not a fallback-read error. */ }
    throw error;
  }
}
