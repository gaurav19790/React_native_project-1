type Event = 'loaded' | 'earned' | 'closed' | 'error';
export type RewardedAdPort = {
  listen: (event: Event, handler: () => void) => () => void;
  load: () => void;
  show: () => Promise<unknown>;
  destroy: () => void;
};
export function watchRewardedAd({ ad, mayShow, onEarn, onFinish, timeoutMs = 20000 }: {
  ad: RewardedAdPort;
  mayShow: () => boolean;
  onEarn: () => void;
  onFinish: (result: 'earned' | 'closed' | 'unavailable' | 'canceled') => void;
  timeoutMs?: number;
}) {
  let ended = false;
  let earned = false;
  let shown = false;
  const listeners: (() => void)[] = [];
  const finish = (result: Parameters<typeof onFinish>[0]) => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    listeners.forEach((remove) => remove());
    try { ad.destroy(); } finally { onFinish(result); }
  };
  const timer = setTimeout(() => finish('unavailable'), timeoutMs);
  try { listeners.push(
    ad.listen('loaded', () => {
      if (ended || shown) return;
      clearTimeout(timer);
      if (!mayShow()) { finish('unavailable'); return; }
      shown = true;
      try { void ad.show().catch(() => finish('unavailable')); }
      catch { finish('unavailable'); }
    }),
    ad.listen('earned', () => {
      if (ended || !shown || earned) return;
      earned = true;
      onEarn();
    }),
    ad.listen('closed', () => finish(earned ? 'earned' : 'closed')),
    ad.listen('error', () => finish('unavailable')),
  );
    ad.load();
  } catch { finish('unavailable'); }
  return () => finish('canceled');
}
