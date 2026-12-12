import { createClient } from 'npm:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') ?? 'http://localhost:8081',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
};
export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
export class HttpError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function env(key: string) {
  const value = Deno.env.get(key);
  if (!value) throw new HttpError('This service has not been configured yet.', 503);
  return value;
}
export const adminClient = () =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
export async function authenticated(req: Request) {
  const token = req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) throw new HttpError('Please sign in first.', 401);
  const admin = adminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new HttpError('Your session expired. Sign in again.', 401);
  return { admin, user: data.user };
}
export async function body(req: Request, maxLength = 16000) {
  if (Number(req.headers.get('content-length')) > maxLength)
    throw new HttpError('Request is too large.', 413);
  const reader = req.body?.getReader();
  if (!reader) throw new HttpError('Invalid request.');
  const decoder = new TextDecoder();
  let size = 0;
  let raw = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxLength) {
      await reader.cancel();
      throw new HttpError('Request is too large.', 413);
    }
    raw += decoder.decode(value, { stream: true });
  }
  raw += decoder.decode();
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError('Invalid request.');
  }
}
export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
    if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error('Service failure', e instanceof Error ? e.name : 'UnknownError');
      return json({ error: 'The service could not complete this request. Please try again.' }, 500);
    }
  });
}
