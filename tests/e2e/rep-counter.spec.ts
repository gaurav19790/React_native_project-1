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
      profile: {
        ...DEFAULT_PROFILE,
        name: 'Counter test',
        city: 'Pune',
        dateOfBirth: '1996-06-15',
      },
    },
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
});
test('counter reviews, validates, appends once and persists multiple sets', async ({
  page,
}, info) => {
  await page.getByRole('button', { name: 'Exercise rep counter', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Choose exercise', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('0 tracked reps')).toBeVisible();
  await expect(page.getByText(/Both sides are tracked automatically/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Left|Right) side$/ })).toHaveCount(0);
  await expect(page.getByText('Live camera guidance on mobile', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Finish set & review', exact: true }).click();
  await page.getByRole('textbox', { name: 'Find exercise for this set' }).fill('Pushups');
  await page.getByRole('button', { name: 'Pushups', exact: true }).click();
  await page.getByRole('button', { name: 'Save reviewed set', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('1–100');
  await page.getByRole('textbox', { name: 'Reviewed reps', exact: true }).fill('12');
  await page.getByRole('button', { name: 'Save reviewed set', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Set added', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Start next set', exact: true }).click();
  await page.getByRole('button', { name: 'Finish set & review', exact: true }).click();
  await page.getByRole('button', { name: 'Repeat Pushups', exact: true }).click();
  await page.getByRole('textbox', { name: 'Reviewed reps', exact: true }).fill('8');
  await page.getByRole('button', { name: 'Save reviewed set', exact: true }).click();
  await page.screenshot({
    path: `artifacts/qa/screenshots/rep-counter-${info.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Close counter', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  const logs = await page.evaluate(
    () => JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!).trainingLogs,
  );
  const log = logs.find((l: { exerciseId: string }) => l.exerciseId === 'Pushups');
  expect(log.sets.map((s: { amount: number }) => s.amount)).toEqual([12, 8]);
});
test('exercise selection, discard protection and disabled photo AI are honest', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Exercise rep counter', exact: true }).click();
  await page.getByRole('button', { name: 'Choose a guided movement' }).click();
  await page.getByRole('button', { name: 'Choose exercise', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search camera exercises', exact: true }).fill('curl');
  await expect(page.getByRole('button', { name: 'Squat', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Biceps curl', exact: true }).click();
  await page.getByRole('button', { name: 'Camera setup & reference', exact: true }).click();
  await expect(page.getByText(/Experimental single-side curl:/)).toBeVisible();
  await page.getByRole('button', { name: 'Right side', exact: true }).click();
  await page.getByRole('button', { name: 'Finish set & review', exact: true }).click();
  await page.getByRole('textbox', { name: 'Reviewed reps', exact: true }).fill('6');
  await page.getByRole('button', { name: 'Close counter', exact: true }).click();
  await expect(page.getByText('Discard this unsaved set?', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Keep this set', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Reviewed reps', exact: true })).toHaveValue('6');
  await page.getByRole('button', { name: 'Close counter', exact: true }).click();
  await page.getByRole('button', { name: 'Discard unsaved set', exact: true }).click();
  await page.getByRole('button', { name: 'Check my form', exact: true }).click();
  await expect(page.getByText('Form Studio', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review my form photo', exact: true })).toHaveCount(
    0,
  );
});
