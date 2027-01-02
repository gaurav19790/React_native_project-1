import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    (state) => {
      localStorage.setItem('gymcoach:welcome:v1', 'seen');
      if (!localStorage.getItem('fitform:mvp-state:v1'))
        localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
    },
    {
      ...INITIAL_STATE,
      onboardingComplete: true,
      profile: { ...DEFAULT_PROFILE, name: 'Studio test', city: 'Pune', dateOfBirth: '1996-06-15' },
    },
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByRole('button', { name: 'Check my form', exact: true }).click();
});

test('25 exercise entries, manual history, comparison and deletion persist without invented scores', async ({
  page,
}) => {
  await expect(page.getByRole('button', { name: /^Learn / })).toHaveCount(25);
  for (const count of ['8', '10']) {
    await page.getByRole('tab', { name: 'Form exercises', exact: true }).click();
    await page.getByRole('button', { name: 'Learn Squat', exact: true }).click();
    await page.getByRole('textbox', { name: 'Practice reps', exact: true }).fill(count);
    await page.getByRole('button', { name: 'Save manual practice', exact: true }).click();
    await expect(
      page.getByText('Practice saved. No photo, video or AI score was stored.', { exact: true }),
    ).toBeVisible();
  }
  const records = await page.evaluate(
    () => JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!).formHistory,
  );
  expect(records).toHaveLength(2);
  expect(records.map((r: { formScore: unknown }) => r.formScore)).toEqual([null, null]);
  await page.getByRole('button', { name: `Compare session ${records[0].id}`, exact: true }).click();
  await page.getByRole('button', { name: `Compare session ${records[1].id}`, exact: true }).click();
  await expect(page.getByText('Reviewed reps change: +2', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Received-frame coverage change: Not available for manual logs', {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Back to workout', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByRole('button', { name: 'Check my form', exact: true }).click();
  await page.getByRole('tab', { name: 'Form history', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Compare session / })).toHaveCount(2);
  await page.getByRole('button', { name: `Delete session ${records[0].id}`, exact: true }).click();
  await page.getByRole('button', { name: 'Keep practice record', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Compare session / })).toHaveCount(2);
  await page.getByRole('button', { name: `Delete session ${records[0].id}`, exact: true }).click();
  await page.getByRole('button', { name: 'Confirm delete practice record', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Compare session / })).toHaveCount(1);
});

test('unsupported exercise stays manual and movement suggestion cannot count before confirmation', async ({
  page,
}) => {
  await page.getByRole('textbox', { name: 'Search form exercises', exact: true }).fill('deadlift');
  await page.getByRole('button', { name: 'Learn Deadlift', exact: true }).click();
  await expect(
    page.getByText(
      'Live recognition/counting is not supported for this exercise. Use the guide and manual practice log.',
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Start live rep counter', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Close exercise guide', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search form exercises', exact: true }).fill('biceps');
  await page.getByRole('button', { name: 'Learn Biceps curl', exact: true }).click();
  await page.getByRole('button', { name: 'Start live rep counter', exact: true }).click();
  await page.getByRole('button', { name: 'Suggest my exercise', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Finish set & review', exact: true }),
  ).toBeDisabled();
  await expect(page.getByLabel('0 tracked reps')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel exercise suggestion', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Finish set & review', exact: true }),
  ).toBeEnabled();
});
