import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.use({ timezoneId: 'Asia/Kolkata' });

test('quick logging outside the plan keeps the date, exact load, notes and earlier history', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date('2026-11-20T18:29:00Z'));
  await page.addInitScript(state => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    if (!localStorage.getItem('fitform:mvp-state:v1'))
      localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, {
    ...INITIAL_STATE, onboardingComplete: true,
    profile: { ...DEFAULT_PROFILE, name: 'Jamie', city: 'Pune', dateOfBirth: '1996-06-15' },
    trainingLogs: [{
      exerciseId: 'Pushups', exerciseName: 'Pushups', date: '2026-11-19', mode: 'reps',
      sets: [{ weightKg: 0, amount: 12, rir: null }], updatedAt: '2026-11-19T11:30:00Z',
    }],
  });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const field = (name: string) => page.getByRole('textbox', { name, exact: true });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await button('Open workout diary').click();
  await button('+ Log an exercise today').click();
  await field('Find exercise to log').fill('Pushups');
  await button('Log today: Pushups').click();
  await expect(page.getByText(/Last time · Bodyweight/)).toBeVisible();
  await button('Switch weight to lb').click();
  await field('Set 1 weight lb').fill('22.5');
  await field('Set 1 reps').fill('10');
  await button('Switch weight to kg').click();
  await expect(field('Set 1 weight kg')).toHaveValue('10.206');
  await button('Switch weight to lb').click();
  await button('Add working set').click();
  await button('Repeat set 1').click();
  await field('Set 2 reps').fill('8');
  await button('Add working set').click();
  await field('Exercise session notes').fill('Slow tempo');
  await button('Close set log').click();
  await button('Cancel').click();
  await page.clock.setFixedTime(new Date('2026-11-20T18:31:00Z'));
  await button('Save working sets').click();
  await expect(button('Close workout diary')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Progress' }).click();
  await button('Open workout diary').click();
  await button('Diary for 2026-11-20').click();
  await expect(page.getByText('Slow tempo', { exact: true })).toBeVisible();
  await expect(page.getByText('1. 22.5 lb × 10 reps')).toBeVisible();
  await expect(page.getByText('2. 22.5 lb × 8 reps')).toBeVisible();
  await expect(page.getByText('183.7', { exact: true }).last()).toBeVisible();
  await page.screenshot({ path: `artifacts/qa/screenshots/diary-${info.project.name}.png`, scale: 'css' });
  await button('Diary for 2026-11-19').click();
  await expect(page.getByText('1. Bodyweight / unloaded × 12 reps')).toBeVisible();
  const logs = await page.evaluate(() => JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!).trainingLogs);
  expect(logs).toHaveLength(2);
  expect(logs[0].sets).toHaveLength(2);
  expect(logs[0].sets[0].weightKg).toBeCloseTo(10.205828325, 8);
});
