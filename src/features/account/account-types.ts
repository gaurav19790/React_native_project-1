export type AccountUser = { id: string; email: string | null; displayName?: string | null; createdAt?: string; emailVerified: boolean; providers: string[] };
export type AccountSession = { user: { id: string; email?: string; displayName?: string; createdAt?: string; created_at?: string } };
export type CloudFitnessState = { state: unknown; revision: number };
