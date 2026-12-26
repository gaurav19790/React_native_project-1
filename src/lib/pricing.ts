export type MembershipPrice = {
  plan: 'monthly' | 'annual';
  amount: number;
  currency: string;
  interval: 'month' | 'year';
};
export function formatPrice(price: MembershipPrice, locale?: string) {
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: price.currency.toUpperCase(),
  });
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter.format(price.amount / 10 ** digits);
}
export function annualSavings(prices: MembershipPrice[]) {
  const month = prices.find((p) => p.plan === 'monthly');
  const year = prices.find((p) => p.plan === 'annual');
  if (
    !month ||
    !year ||
    month.currency !== year.currency ||
    month.amount <= 0 ||
    year.amount >= month.amount * 12
  )
    return null;
  const savings = Math.floor(((month.amount * 12 - year.amount) * 100) / (month.amount * 12));
  return savings > 0 ? savings : null;
}
