import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    (state) => {
      localStorage.setItem('gymcoach:welcome:v1', 'seen');
      localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
    },
    {
      ...INITIAL_STATE,
      onboardingComplete: true,
      profile: {
        ...DEFAULT_PROFILE,
        name: 'Plan test',
        city: 'Pune',
        dateOfBirth: '1996-06-15',
        age: 30,
      },
      savedWorkouts: [1, 2, 3, 4].map((n) => ({
        id: `saved-${n}`,
        title: `Existing routine ${n}`,
        createdAt: '2026-11-20T00:00:00Z',
        source: 'manual',
        entries: [{ exerciseId: 'Pushups', sets: 3, reps: 10, restSeconds: 60 }],
      })),
    },
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
});
test('downgraded routines stay usable while new routines respect the free limit', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByRole('button', { name: 'Exercise library & workout builder' }).click();
  await page.getByRole('button', { name: 'Saved workouts', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Use Existing routine 4', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Use Existing routine 4', exact: true }).click();
  await page.getByRole('button', { name: 'Copy & edit Existing routine 4', exact: true }).click();
  await page.getByRole('button', { name: 'Save & use workout →', exact: true }).click();
  await expect(page.getByText(/Starter includes 3 saved routines/)).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Workout title', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Explore Coach Plus routine limit' }).click();
  await expect(page.getByText(/Save up to 50 custom routines/)).toBeVisible();
});
test('extended summaries open the membership offer and keep the free summary available', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Progress' }).click();
  await expect(page.getByRole('button', { name: '7-day summary', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '30-day summary · Coach Plus', exact: true }).click();
  await expect(
    page.getByText(/Review recorded training and food entries across 30 or 90 days/),
  ).toBeVisible();
});
