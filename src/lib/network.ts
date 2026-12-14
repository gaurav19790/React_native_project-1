// Keep SDK requests bounded on weak mobile networks. SDKs supplying their own
// signal retain control (database and long-running AI calls use separate limits).
export function createTimedFetch(fetcher: typeof fetch = fetch, timeoutMs = 15000): typeof fetch {
  return async (input, init) => {
    if (init?.signal) return fetcher(input, init);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetcher(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
}
