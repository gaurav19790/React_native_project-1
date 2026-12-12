export type StorePlan = {
  plan: 'monthly' | 'annual';
  packageId: string;
  price: string;
};
export type StoreMembership = {
  active: boolean;
  expires_at: string | null;
  will_renew: boolean;
  provider?: 'stripe' | 'store' | null;
};
