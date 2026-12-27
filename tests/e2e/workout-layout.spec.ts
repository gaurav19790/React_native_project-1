import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';
import { trainingGuide } from '../../src/lib/fitness-goals';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    (state) => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      state.completedExercises = [`${today}:0:0:Retired exercise`];
      localStorage.setItem('gymcoach:welcome:v1', 'seen');
      localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
    },
    {
      ...INITIAL_STATE,
      onboardingComplete: true,
      profile: { ...DEFAULT_PROFILE, name: 'Layout test', city: 'Pune', dateOfBirth: '1996-06-15' },
    },
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByText('Mon', { exact: true }).click();
});

async function expectPlanInFirstScreen(page: import('@playwright/test').Page) {
  const first = page.getByRole('checkbox').first();
  await expect(first).toBeVisible();
  const bounds = await first.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.y + 35).toBeLessThan(page.viewportSize()!.height - 80);
}

test('the workout plan starts in the first screen and long guidance opens on demand', async ({
  page,
}, info) => {
  await expectPlanInFirstScreen(page);
  await expect(page.getByRole('tab')).toHaveCount(5);
  await expect(page.getByRole('tab', { name: 'Challenge', exact: true })).toHaveCount(0);
  for (const name of ['Today', 'Workout', 'Food', 'Progress', 'Profile']) {
    const bounds = await page.getByRole('tab', { name, exact: true }).boundingBox();
    expect(bounds!.height).toBeGreaterThanOrEqual(48);
    expect(bounds!.width).toBeGreaterThanOrEqual(48);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height - 12);
  }
  await expect(page.getByText('0/6', { exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(6);
  await expect(
    page.getByText(trainingGuide(DEFAULT_PROFILE).preparation, { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Check my form', exact: true })).toBeVisible();
  await page.screenshot({ path: `artifacts/workout-grid-${info.project.name}.png`, scale: 'css' });
  await page.getByRole('button', { name: 'Workout tips', exact: true }).click();
  await expect(
    page.getByText(trainingGuide(DEFAULT_PROFILE).preparation, { exact: true }),
  ).toBeVisible();
  await page.getByRole('tab', { name: 'Today' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await expectPlanInFirstScreen(page);
});

test('a temporary swap opens the correct exercise log and can be undone', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(button('Swap Dumbbell Squat')).toHaveCount(0);
  await button('Log sets for Dumbbell Squat').click();
  await button('Guide & photos').click();
  await expect(page.getByText('How to perform', { exact: true })).toBeVisible();
  await button('Hide guide').click();
  await button('Swap Dumbbell Squat').click();
  await page.getByRole('button', { name: /^Bodyweight Squat / }).click();
  await button('Log sets for Bodyweight Squat').click();
  await expect(page.getByLabel('Set 1 reps', { exact: true })).toBeVisible();
  await button('Swap Bodyweight Squat').click();
  await button('Restore original exercise').click();
  await expect(button('Log sets for Dumbbell Squat')).toBeVisible();
  await expect(button('Log sets for Bodyweight Squat')).toHaveCount(0);
});

test('focus filters collapse and restore the full exercise list', async ({ page }) => {
  const filter = page.getByRole('button', { name: 'Filter exercises' });
  const push = page.getByRole('button', { name: 'Push', exact: true });
  await expect(push).toHaveCount(0);
  await filter.click();
  await push.click();
  await expect(filter.getByText('Push', { exact: true })).toBeVisible();
  await expect(push).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Log sets for Dumbbell Squat' })).toHaveCount(0);
  await filter.click();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.getByRole('checkbox')).toHaveCount(6);
});

test('the completion control and exercise details are independent', async ({ page }) => {
  const check = page.getByRole('checkbox', { name: 'Complete Dumbbell Squat' });
  const log = page.getByRole('button', { name: 'Log sets for Dumbbell Squat' });
  await log.click();
  await page.getByRole('button', { name: 'Close set log' }).click();
  await expect(check).not.toBeChecked();
  await check.click();
  await expect(check).toBeChecked();
  await log.click();
  await expect(page.getByRole('button', { name: 'Swap Dumbbell Squat' })).toHaveCount(0);
});

test('camera exercise dropdown filters and closes without showing a row of exercise chips', async ({
  page,
}, info) => {
  await page.getByRole('button', { name: 'Exercise rep counter', exact: true }).click();
  await page.getByRole('button', { name: 'Choose a guided movement' }).click();
  await expect(page.getByRole('button', { name: 'Squat', exact: true })).toHaveCount(0);
  await expect(page.getByText('Camera setup', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Choose exercise', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search camera exercises', exact: true }).fill('pushup');
  await expect(page.getByRole('button', { name: 'Biceps curl', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Push-up', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Choose exercise', exact: true })).toContainText(
    'Push-up',
  );
  await expect(
    page.getByRole('textbox', { name: 'Search camera exercises', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByLabel('0 tracked reps')).toBeVisible();
  await page.screenshot({ path: `artifacts/camera-layout-${info.project.name}.png`, scale: 'css' });
  await page.getByRole('button', { name: 'Choose exercise', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Search camera exercises', exact: true })
    .fill('not-a-movement');
  await expect(
    page.getByText('No supported movement matches your search.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close exercise picker', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Choose exercise', exact: true })).toContainText(
    'Push-up',
  );
});
