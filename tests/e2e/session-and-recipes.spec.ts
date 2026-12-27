import { test, expect } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'));
  await page.addInitScript(state => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    if (!localStorage.getItem('fitform:mvp-state:v1'))
      localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, {
    ...INITIAL_STATE, onboardingComplete: true,
    profile: { ...DEFAULT_PROFILE, name: 'Jamie', city: 'Pune', dateOfBirth: '1996-06-15' },
    meals: [
      { id: '1', date: '2026-11-20', name: 'Rice', calories: 200, protein: 4 },
      { id: '2', date: '2026-11-20', name: 'Beans', calories: 100, protein: 8 },
    ],
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
});

test('two sessions keep distinct sets and feedback, and previous values can be reused', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.getByRole('tab', { name: 'Workout' }).click();
  await button('Open workout diary').click();
  for (const reps of ['8', '10']) {
    await button('Start new session').click();
    await button('+ Log an exercise today').click();
    await page.getByLabel('Find exercise to log').fill('Pushups');
    await button('Log today: Pushups').click();
    if (reps === '10') {
      await expect(page.getByText(/Last time was demanding/)).toBeVisible();
      await button('Use previous set 1').click();
      await expect(page.getByLabel('Set 1 reps', { exact: true })).toHaveValue('8');
    }
    await page.getByLabel('Set 1 reps', { exact: true }).fill(reps);
    await button('Save working sets').click();
    await button('Finish session').click();
    await button('Hard').click();
    await expect(button('Start new session')).toBeVisible();
    await page.clock.setFixedTime(new Date('2026-11-20T14:00:00Z'));
  }
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Progress' }).click();
  await page.getByRole('button', { name: /Exercise trends/ }).click();
  await expect(page.getByText('Total repetitions · Last 2 entries')).toBeVisible();
  await button('Open workout diary').click();
  await button('Session 1 · Done').click();
  await expect(page.getByText('1. Bodyweight / unloaded × 8 reps')).toBeVisible();
  await button('Session 2 · Done').click();
  await expect(page.getByText('1. Bodyweight / unloaded × 10 reps')).toBeVisible();
});

test('a plate calculation fills only the selected barbell set', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.getByRole('tab', { name: 'Workout' }).click();
  await button('Open workout diary').click();
  await button('+ Log an exercise today').click();
  await page.getByLabel('Find exercise to log').fill('Barbell Squat');
  await button('Log today: Barbell Squat').click();
  await button('Plate calculator for set 1').click();
  await page.getByLabel('Total barbell weight').fill('60');
  await expect(page.getByText('1 × 20 kg')).toBeVisible();
  await button('Use 60 kg for this set').click();
  await expect(page.getByLabel('Set 1 weight kg')).toHaveValue('60');
  await page.getByLabel('Set 1 reps', { exact: true }).fill('5');
  await button('Save working sets').click();
  await expect(page.getByText('1. 60 kg × 5 reps')).toBeVisible();
});

test('saved recipes use per-portion values without changing original meal entries', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.getByRole('tab', { name: 'Food' }).click();
  await page.getByRole('button', { name: /Favorites & recipes/ }).click();
  await button('Save Rice as favorite').click();
  await button('Create recipe').click();
  await page.getByLabel('Recipe name').fill('Rice bowl');
  await page.getByLabel('Recipe portions').fill('2');
  await page.getByRole('checkbox', { name: /Rice/ }).click();
  await page.getByRole('checkbox', { name: /Beans/ }).click();
  await button('Save recipe').click();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Food' }).click();
  await page.getByRole('button', { name: /Favorites & recipes/ }).click();
  await expect(button('Log Rice')).toBeVisible();
  await button('Log Rice bowl').click();
  await expect(page.getByLabel('Meal calories')).toHaveValue('150');
  await expect(page.getByLabel('Meal protein')).toHaveValue('6');
  await page.getByLabel('Number of portions').fill('0.5');
  await button('Log meal').click();
  await expect(page.getByText('Rice bowl · 75 kcal', { exact: true })).toBeVisible();
});

test('a target from two comparable sessions is editable and does not save until confirmed', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.evaluate(() => {
    const key = 'fitform:mvp-state:v1';
    const data = JSON.parse(localStorage.getItem(key)!);
    data.workoutSessions = ['18', '19'].map((day, index) => ({
      id: `00000000-0000-4000-8000-00000000000${index}`,
      date: `2026-11-${day}`, startedAt: `2026-11-${day}T10:00:00Z`,
      finishedAt: `2026-11-${day}T11:00:00Z`, effort: 'Easy',
    }));
    data.trainingLogs = data.workoutSessions.map((session: { id: string; date: string; finishedAt: string }) => ({
      exerciseId: 'Pushups', exerciseName: 'Pushups', workoutSessionId: session.id,
      date: session.date, mode: 'reps', updatedAt: session.finishedAt,
      sets: [{ amount: 8, weightKg: 5, rir: 3 }],
    }));
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await button('Open workout diary').click();
  await button('+ Log an exercise today').click();
  await page.getByLabel('Find exercise to log').fill('Pushups');
  await button('Log today: Pushups').click();
  await page.getByRole('button', { name: /Try 9 reps at 5 kg/ }).click();
  const reps = page.getByLabel('Set 1 reps', { exact: true });
  await expect(reps).toHaveValue('9');
  await expect(page.getByLabel('Set 1 weight kg')).toHaveValue('5');
  await reps.fill('7');
  await button('Close set log').click();
  await button('Discard changes').click();
  const logs = await page.evaluate(() => JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!).trainingLogs);
  expect(logs).toHaveLength(2);
  expect(logs.every((log: { sets: { amount: number }[] }) => log.sets[0].amount === 8)).toBe(true);
});
