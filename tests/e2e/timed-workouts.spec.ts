import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'));
  await page.addInitScript(state => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    if (!localStorage.getItem('fitform:mvp-state:v1')) localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, { ...INITIAL_STATE, onboardingComplete: true,
    profile: { ...DEFAULT_PROFILE, name: 'Timed test', city: 'Pune', dateOfBirth: '1996-06-15', age: 30 },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
});

test('manual timed routine saves seconds and opens a duration log after reloading', async ({ page }) => {
  await page.getByRole('button', { name: 'Exercise library & workout builder' }).click();
  await page.getByRole('textbox', { name: 'Search exercises', exact: true }).fill('Plank');
  await page.getByRole('button', { name: 'Add Plank', exact: true }).click();
  await page.getByRole('button', { name: 'My workout (1)', exact: true }).click();
  await page.getByRole('textbox', { name: 'Workout title', exact: true }).fill('Timed core test');
  await page.getByRole('radio', { name: 'Track Plank in seconds', exact: true }).click();
  await page.getByRole('textbox', { name: 'Plank Duration · sec', exact: true }).fill('90');
  await page.getByRole('textbox', { name: 'Plank Sets', exact: true }).fill('2');
  await page.getByRole('button', { name: 'Save & use workout →', exact: true }).click();
  await page.getByRole('button', { name: 'Close library', exact: true }).click();
  await expect(page.getByText(/2 sets · 90 sec/)).toBeVisible();
  await expect(page.getByText(/90 sec reps/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Log sets for Plank', exact: true }).click();
  await expect(page.getByLabel('Set 1 seconds', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Set 1 reps', { exact: true })).toHaveCount(0);
  await page.getByLabel('Set 1 seconds', { exact: true }).fill('90');
  await page.getByLabel('Set 2 seconds', { exact: true }).fill('80');
  await page.getByRole('button', { name: 'Save working sets', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByRole('button', { name: 'Log sets for Plank', exact: true }).click();
  await expect(page.getByLabel('Set 1 seconds', { exact: true })).toHaveValue('90');
  await expect(page.getByLabel('Set 2 seconds', { exact: true })).toHaveValue('80');
});

test('a timed draft rejects an invalid duration instead of saving a broken routine', async ({ page }) => {
  await page.getByRole('button', { name: 'Exercise library & workout builder' }).click();
  await page.getByRole('textbox', { name: 'Search exercises', exact: true }).fill('Plank');
  await page.getByRole('button', { name: 'Add Plank', exact: true }).click();
  await page.getByRole('button', { name: 'My workout (1)', exact: true }).click();
  await page.getByRole('radio', { name: 'Track Plank in seconds', exact: true }).click();
  await page.getByRole('textbox', { name: 'Plank Duration · sec', exact: true }).fill('3601');
  await page.getByRole('button', { name: 'Save & use workout →', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('1–3600 seconds');
  const savedCount = await page.evaluate(() => JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!).savedWorkouts.length);
  expect(savedCount).toBe(0);
});

test('changing a plan to seconds does not reinterpret repetitions already logged today', async ({ page }) => {
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!);
    state.savedWorkouts = [{ id: 'timed', title: 'Timed core', createdAt: '2026-11-20T12:00:00Z', source: 'manual',
      entries: [{ exerciseId: 'Plank', sets: 1, reps: 90, mode: 'seconds', restSeconds: 60 }] }];
    state.activeWorkoutId = 'timed';
    state.trainingLogs = [{ exerciseId: 'Plank', exerciseName: 'Plank', date: '2026-11-20', mode: 'reps',
      sets: [{ weightKg: 0, amount: 8, rir: null }], updatedAt: '2026-11-20T12:00:00Z' }];
    localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByRole('button', { name: 'Log sets for Plank', exact: true }).click();
  await expect(page.getByLabel('Set 1 reps', { exact: true })).toHaveValue('8');
  await expect(page.getByLabel('Set 1 seconds', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Today’s saved sets use repetitions/)).toBeVisible();
});
