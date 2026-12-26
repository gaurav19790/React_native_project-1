import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.use({ timezoneId: 'Asia/Kolkata' });

test('Today follows the local schedule and counts only completed days and weigh-ins since Monday', async ({ page }) => {
  // Tuesday in Mumbai, still Monday in UTC. Sunday and Wednesday are outside the summary.
  await page.clock.setFixedTime(new Date('2026-11-16T21:00:00Z'));
  await page.addInitScript((state) => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, {
    ...INITIAL_STATE,
    onboardingComplete: true,
    profile: {
      ...DEFAULT_PROFILE, name: 'Diary test', city: 'Mumbai', dateOfBirth: '1996-06-15',
      workoutDaysPerWeek: 4, experienceLevel: 'intermediate',
    },
    completedWorkoutDays: ['2026-11-15', '2026-11-16', '2026-11-17', '2026-11-18'],
    weighIns: ['2026-11-15', '2026-11-17'].map((date) => ({ id: date, date, weightKg: 75 })),
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await expect(page.getByText('2 / 4 workout days completed')).toBeVisible();
  await expect(page.getByText('1 weigh-in since Monday')).toBeVisible();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByText('Mon', { exact: true }).click();
  await expect(page.getByText('Upper body', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Today' }).click();
  await expect(page.getByText('Legs and core', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'See plan', exact: true }).click();
  await expect(page.getByText('Legs and core', { exact: true })).toBeVisible();
});
