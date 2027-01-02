import { test, expect } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-18T10:00:00Z'));
  await page.addInitScript(state => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    if (!localStorage.getItem('fitform:mvp-state:v1')) localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, { ...INITIAL_STATE, onboardingComplete: true,
    profile: { ...DEFAULT_PROFILE, name: 'Routine QA', dateOfBirth: '1996-06-15', city: 'Pune' },
    savedWorkouts: ['one', 'two', 'three'].map(id => ({ id, title: `Routine ${id}`, createdAt: '2026-11-17T09:00:00Z', source: 'manual', entries: [{ exerciseId: 'Dumbbell_Bicep_Curl', sets: 3, reps: 10, restSeconds: 90 }] })),
    trainingLogs: [{ exerciseId: 'Dumbbell_Bicep_Curl', exerciseName: 'Dumbbell Bicep Curl', date: '2026-11-17', mode: 'reps', sets: [{ weightKg: 10, amount: 8, rir: null }], updatedAt: '2026-11-17T09:00:00Z' }],
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo', exact: true }).click();
  await page.getByRole('tab', { name: 'Workout', exact: true }).click();
});

test('edit a routine at the free limit, reuse it and preserve previous logs across reload', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Open my routines').click();
  await button('Edit Routine one').click();
  await page.getByRole('textbox', { name: 'Workout title', exact: true }).fill('Back and biceps');
  await button('Save routine changes').click();
  await expect(page.getByText('Routine updated. Your previous workout logs are unchanged.', { exact: true })).toBeVisible();
  await button('Use Back and biceps').click();
  await button('Close library').click();
  await expect(page.getByText('Back and biceps', { exact: true }).first()).toBeVisible();
  await page.reload();
  await button('Explore local demo').click();
  await page.getByRole('tab', { name: 'Workout', exact: true }).click();
  await expect(page.getByText('Back and biceps', { exact: true }).first()).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!));
  expect(saved.savedWorkouts).toHaveLength(3);
  expect(saved.savedWorkouts[0].id).toBe('one');
  expect(saved.trainingLogs[0].sets[0]).toMatchObject({ weightKg: 10, amount: 8 });
});

test('muscle choice updates one recurring weekday; compact logging keeps inputs and history', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Train Biceps every Wednesday').click();
  await expect(page.getByText('Every Wednesday updated to Biceps.', { exact: true })).toBeVisible();
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!));
  expect(saved.weeklyFocus).toEqual({ Wednesday: 'biceps' });
  await button('Undo').click();
  await expect(page.getByText('Previous weekly plan restored.', { exact: true })).toBeVisible();
  await button('Train Biceps every Wednesday').click();
  await button('Log sets for Dumbbell Bicep Curl').click();
  await page.getByRole('textbox', { name: 'Set 1 weight kg', exact: true }).fill('12');
  await page.getByRole('textbox', { name: 'Set 1 reps', exact: true }).fill('9');
  await button('Compact log').click();
  await expect(page.getByRole('textbox', { name: 'Set 1 weight kg', exact: true })).toHaveValue('12');
  await expect(page.getByRole('textbox', { name: 'Set 1 reps', exact: true })).toHaveValue('9');
  await button('Guided view').click();
  await expect(page.getByRole('textbox', { name: 'Set 1 reps', exact: true })).toHaveValue('9');
  await button('Compact log').click();
  await button('Save working sets').click();
  await page.reload();
  await button('Explore local demo').click();
  await page.getByRole('tab', { name: 'Workout', exact: true }).click();
  await button('Log sets for Dumbbell Bicep Curl').click();
  await expect(button('Compact log')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('textbox', { name: 'Set 1 reps', exact: true })).toHaveValue('9');
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!));
  expect(saved.trainingLogs).toHaveLength(2);
  expect(saved.weeklyFocus).toEqual({ Wednesday: 'biceps' });
});
