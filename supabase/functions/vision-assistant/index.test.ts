import { HttpError } from '../_shared/http.ts';

Deno.test(
  'vision endpoint authenticates, requires consent, meters usage and validates/refuses output',
  async (t) => {
    const originalFetch = globalThis.fetch;
    const originalServe = Deno.serve;
    const keys = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'OPENAI_API_KEY', 'OPENAI_MODEL'];
    const previous = keys.map((k) => Deno.env.get(k));
    Deno.env.set(keys[0], 'https://example.supabase.co');
    Deno.env.set(keys[1], 'test-service-key');
    Deno.env.set(keys[2], 'test-provider-key');
    Deno.env.set(keys[3], 'test-vision-model');
    let handle: (req: Request) => Promise<Response> = () => {
      throw new HttpError('Handler was not captured');
    };
    let quotaBlocked = false;
    let providerCalls = 0;
    let reservations = 0;
    let refused = false;
    let output: unknown = {
      usable: true,
      summary: 'Review this estimate.',
      assumptions: ['Serving size is uncertain.'],
      items: [{ name: 'Rice', portion: 'One bowl', calories: 200, protein: 4, carbs: 42, fat: 1 }],
    };
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith('/auth/v1/user'))
        return Response.json({
          id: '11111111-1111-1111-1111-111111111111',
          aud: 'authenticated',
          email: 'test@example.com',
          created_at: new Date().toISOString(),
          app_metadata: {},
          user_metadata: {},
        });
      if (url.includes('/rpc/consume_ai_request')) {
        reservations++;
        return quotaBlocked
          ? Response.json({ code: 'P0001', message: 'AI_QUOTA_EXCEEDED' }, { status: 400 })
          : Response.json(1);
      }
      if (url === 'https://api.openai.com/v1/responses') {
        providerCalls++;
        const request = JSON.parse(String(init?.body));
        if (request.store !== false) throw new Error('Response persistence enabled');
        return Response.json({
          status: 'completed',
          output: [
            {
              content: refused
                ? [{ type: 'refusal', refusal: 'Unable to review.' }]
                : [{ type: 'output_text', text: JSON.stringify(output) }],
            },
          ],
        });
      }
      throw new Error(`Unexpected network call: ${url}`);
    }) as typeof fetch;
    Deno.serve = ((...args: unknown[]) => {
      handle = args[args.length - 1] as typeof handle;
      return {};
    }) as typeof Deno.serve;
    try {
      await import('./index.ts');
      Deno.serve = originalServe;
      const invoke = (body: unknown, auth = true) =>
        handle(
          new Request('http://localhost/vision', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(auth ? { Authorization: 'Bearer test-user-token' } : {}),
            },
            body: JSON.stringify(body),
          }),
        );
      const meal = {
        action: 'meal',
        consent: true,
        description: 'One bowl of cooked rice',
        photo: null,
      };
      await t.step('unauthenticated and unconsented requests never call the provider', async () => {
        if ((await invoke(meal, false)).status !== 401) throw new Error('Missing auth accepted');
        if ((await invoke({ ...meal, consent: false })).status !== 400)
          throw new Error('Consent was not required');
        if (providerCalls !== 0 || reservations !== 0)
          throw new Error('Invalid request consumed usage');
      });
      await t.step('valid meal is returned only after quota reservation', async () => {
        const response = await invoke(meal);
        const data = await response.json();
        if (
          response.status !== 200 ||
          data.items[0].calories !== 200 ||
          reservations !== 1 ||
          providerCalls !== 1
        )
          throw new Error('Meal validation or metering failed');
      });
      await t.step('quota exhaustion does not reach the provider', async () => {
        quotaBlocked = true;
        const before = providerCalls;
        if ((await invoke(meal)).status !== 429 || providerCalls !== before)
          throw new Error('Quota bypassed');
        quotaBlocked = false;
      });
      await t.step('refusals and invalid nutrition are not accepted as estimates', async () => {
        refused = true;
        if ((await invoke(meal)).status !== 422) throw new Error('Refusal accepted');
        refused = false;
        output = {
          usable: true,
          summary: 'Bad output',
          assumptions: [],
          items: [
            { name: 'Rice', portion: 'One bowl', calories: -200, protein: 4, carbs: 42, fat: 1 },
          ],
        };
        if ((await invoke(meal)).status !== 502) throw new Error('Negative nutrition accepted');
      });
      await t.step('form review uses its own validated observation schema', async () => {
        output = {
          usable: true,
          summary: 'Limited still-photo observations.',
          positives: ['Shoulder and hip are visible.'],
          observations: [
            {
              observation: 'Possible hip drift.',
              adjustment: 'Review body alignment with a qualified coach.',
              why: 'One still image cannot establish the whole movement.',
            },
          ],
          limitations: ['Motion and load were not assessed.'],
        };
        const response = await invoke({
          action: 'form',
          consent: true,
          exercise: 'Push-up',
          experience: 'beginner',
          photo: 'data:image/jpeg;base64,/9j/AA==',
        });
        if (response.status !== 200 || !(await response.json()).limitations.length)
          throw new Error('Form schema failed');
      });
    } finally {
      globalThis.fetch = originalFetch;
      Deno.serve = originalServe;
      keys.forEach((key, i) =>
        previous[i] === undefined ? Deno.env.delete(key) : Deno.env.set(key, previous[i]!),
      );
    }
  },
);
