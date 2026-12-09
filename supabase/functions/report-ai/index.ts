import { z } from 'npm:zod@4';
import { authenticated, body, HttpError, json, serve } from '../_shared/http.ts';

const schema = z.object({
  source: z.enum(['goal', 'coach', 'workout', 'meal', 'form']),
  reason: z.enum(['unsafe', 'inaccurate', 'offensive', 'other']),
  content: z.string().trim().min(1).max(8000),
  notes: z.string().trim().max(1000).default(''),
});
serve(async (req) => {
  const { admin, user } = await authenticated(req);
  const parsed = schema.safeParse(await body(req, 48000));
  if (!parsed.success) throw new HttpError('Choose a reason and include the AI response to report.');
  const report = parsed.data;
  const { error } = await admin.rpc('submit_ai_report', {
    actor: user.id, report_source: report.source, report_reason: report.reason,
    report_content: report.content, report_notes: report.notes,
  });
  if (error?.message.includes('REPORT_RATE_LIMIT')) throw new HttpError('You can send up to five reports per hour. Please try again later.', 429);
  if (error) throw new HttpError('Your report was not saved. Please try again.', 503);
  return json({ submitted: true });
});
