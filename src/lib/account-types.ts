export type AccountUser = { id: string; email: string | null; displayName?: string | null; emailVerified: boolean; providers: string[] };
export type AccountSession = { user: { id: string; email?: string; displayName?: string } };
export type CloudFitnessState = { state: unknown; revision: number };
