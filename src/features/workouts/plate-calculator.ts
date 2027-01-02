import type { WeightUnit } from './training-log';

export const plateSizes = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
};

// Work in thousandths of the selected unit to avoid rounding a load up.
export function platePlan(target: number, bar: number, unit: WeightUnit, available: number[]) {
  const limit = unit === 'kg' ? 1000 : 2204.622;
  if (![target, bar].every(n => Number.isFinite(n) && n > 0 && n <= limit) || bar > target)
    return null;
  const sizes = plateSizes[unit].filter(size => available.includes(size));
  const targetUnits = Math.round(target * 1000);
  const barUnits = Math.round(bar * 1000);
  const step = unit === 'kg' ? 1250 : 2500;
  const max = Math.floor((targetUnits - barUnits) / (2 * step));
  // Find the fewest plates for each attainable load, even with missing sizes.
  const counts = Array<number>(max + 1).fill(Infinity);
  const last = Array<number>(max + 1).fill(0);
  counts[0] = 0;
  for (let weight = 1; weight <= max; weight++) {
    for (const size of sizes) {
      const cost = size * 1000 / step;
      if (cost <= weight && counts[weight - cost] + 1 < counts[weight]) {
        counts[weight] = counts[weight - cost] + 1;
        last[weight] = size;
      }
    }
  }
  let remaining = max;
  while (!Number.isFinite(counts[remaining])) remaining--;
  const total = barUnits + remaining * step * 2;
  const used = new Map<number, number>();
  while (remaining > 0) {
    const size = last[remaining];
    used.set(size, (used.get(size) ?? 0) + 1);
    remaining -= size * 1000 / step;
  }
  const plates = sizes.filter(size => used.has(size)).map(size => ({ size, count: used.get(size)! }));
  return { plates, total: total / 1000, exact: total === targetUnits };
}
