import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'));
  await page.addInitScript((state) => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    if (!localStorage.getItem('fitform:mvp-state:v1'))
      localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, {
    ...INITIAL_STATE, onboardingComplete: true,
    profile: { ...DEFAULT_PROFILE, name: 'Jamie', city: 'Pune', dateOfBirth: '1996-06-15', age: 30,
      availableEquipment: null },
    completedExercises: [null, 15],
    meals: [null, { id: 'bad', calories: 'broken' },
      { id: 'lunch', name: 'Lunch', date: '2026-11-20', calories: 450, protein: 25 }],
    trainingLogs: [{ exerciseId: 'Pushups', exerciseName: 'Pushups', date: '2026-11-19', mode: 'reps',
      sets: [{ weightKg: 0, amount: 8, rir: 3 }, { weightKg: 0, amount: 7, rir: 2 }],
      updatedAt: '2026-11-19T12:00:00Z' }],
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
});

test('partial cache corruption preserves valid food and workout screens', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.getByRole('tab', { name: 'Food' }).click();
  await expect(page.getByLabel('450 calories logged')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove Lunch' })).toBeVisible();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await expect(page.getByRole('button', { name: /^Log sets for / }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('previous sets can be copied and rest timer reconciles elapsed background time', async ({ page }) => {
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByText('Mon', { exact: true }).click();
  await page.getByRole('button', { name: 'Exercise library & workout builder' }).click();
  await page.getByRole('textbox', { name: 'Search exercises', exact: true }).fill('Pushups');
  await page.getByRole('button', { name: 'Add Pushups', exact: true }).click();
  await page.getByRole('button', { name: 'My workout (1)', exact: true }).click();
  await page.getByRole('button', { name: 'Save & use workout →', exact: true }).click();
  await page.getByRole('button', { name: 'Close library', exact: true }).click();
  await page.getByRole('button', { name: 'Log sets for Pushups', exact: true }).click();
  await page.getByRole('button', { name: 'Copy previous session' }).click();
  await expect(page.getByRole('textbox', { name: 'Set 1 reps', exact: true })).toHaveValue('8');
  await expect(page.getByRole('textbox', { name: 'Set 2 reps', exact: true })).toHaveValue('7');
  await page.getByRole('button', { name: /^Start \d+ sec rest$/ }).click();
  await page.clock.setFixedTime(new Date('2026-11-20T12:10:00Z'));
  await expect(page.getByText('Rest complete', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save working sets', exact: true }).click();
  await expect(page.getByText(/Saved today/)).toBeVisible();
  await page.getByRole('button', { name: 'Log sets for Pushups', exact: true }).click();
  await expect(page.getByText('Previous session · 2026-11-19')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Set 1 reps', exact: true })).toHaveValue('8');
});
test('ad-free offer describes delivered benefits without advertising unavailable AI quota', async ({ page }) => {
  await page.getByRole('tab', { name: 'Profile' }).click();
  await page.getByRole('button', { name: 'Account & privacy', exact: true }).click();
  await expect(page.getByText('gauravlaunchroom@gmail.com', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Explore Coach Plus options' }).click();
  await expect(page.getByText('An ad-free routine', { exact: true })).toBeVisible();
  await expect(page.getByText(/60 AI requests|3 AI requests/)).toHaveCount(0);
  await expect(page.getByText(/does not include AI services/)).toBeVisible();
});
