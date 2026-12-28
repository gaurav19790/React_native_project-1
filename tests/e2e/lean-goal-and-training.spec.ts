import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'));
});

test('lean muscle onboarding persists and working sets can be saved, updated and removed', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Build my plan →' }).click();
  await page.getByRole('textbox', { name: 'What should we call you?' }).fill('Jamie');
  await page.getByRole('button', { name: 'Date of birth', exact: true }).click();
  await page.getByRole('button', { name: 'Choose birth year' }).click();
  await page.getByRole('button', { name: 'Birth year 1996', exact: true }).click();
  await page.getByRole('button', { name: 'Choose birth month' }).click();
  await page.getByRole('button', { name: 'Birth month June', exact: true }).click();
  await page.getByRole('button', { name: 'Birth date 1996-06-15', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm birth date' }).click();
  await page.getByRole('textbox', { name: 'City', exact: true }).fill('Pune');
  await page.getByRole('button', { name: 'Continue →' }).click();
  if (process.env.EXPO_PUBLIC_AI_ENABLED !== 'true') {
    await expect(page.getByRole('button', { name: '✦ Help me choose with AI' })).toHaveCount(0);
    await expect(page.getByRole('checkbox', { name: /Use AI to interpret my goal/ })).toHaveCount(0);
  }
  const leanGoal = page.getByRole('button', {
    name: /Build lean muscle Gradual|Build lean muscle Build strength/,
  });
  await leanGoal.click();
  await expect(leanGoal).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({
    path: `artifacts/lean-goal-${testInfo.project.name}.png`,
    animations: 'disabled',
    fullPage: true,
    scale: 'css',
  });
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: 'Beginner', exact: true }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: 'At home', exact: true }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: '7', exact: true }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByRole('textbox', { name: 'Target weight · kg' })).toHaveValue('75');
  await page.getByRole('textbox', { name: 'Current weight · kg' }).fill('83');
  await page.getByRole('textbox', { name: 'Target weight · kg' }).fill('70');
  await expect(page.getByText(/fat loss with strength training/)).toBeVisible();
  for (let step = 0; step < 4; step++) {
    await page.getByRole('button', { name: 'Back', exact: true }).click();
  }
  await page.getByRole('button', { name: /Lose body fat/ }).click();
  await leanGoal.click();
  for (let step = 0; step < 4; step++) {
    await page.getByRole('button', { name: 'Continue →' }).click();
  }
  await expect(page.getByRole('textbox', { name: 'Target weight · kg' })).toHaveValue('70');
  for (let step = 0; step < 4; step++) {
    await page.getByRole('button', { name: 'Continue →' }).click();
  }
  await expect(
    page.getByText(/Build lean muscle · 3 strength sessions · 4 recovery sessions/),
  ).toBeVisible();
  await expect(page.getByText('Fat loss & strength', { exact: true })).toBeVisible();
  await expect(page.getByText(/83 kg → 70 kg/)).toBeVisible();
  await page.getByRole('button', { name: 'Start my journey →' }).click();
  await page.reload();
  await page.getByRole('button', { name: /Explore local demo/ }).click();
  await expect(page.getByText('83 → 70 kg', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Progress' }).click();
  await expect(page.getByText('Starting 83 kg · Target 70 kg', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Today' }).click();
  await expect(page.getByText('Build lean muscle', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Food' }).click();
  await expect(page.getByText('Build lean muscle', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByText('Mon', { exact: true }).click();
  await expect(page.getByText('Your first weeks, made simple', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Workout tips', exact: true }).click();
  await expect(page.getByText('Your first weeks, made simple', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Workout tips', exact: true }).click();
  const logButton = page.getByRole('button', { name: /^Log sets for / }).first();
  await logButton.click();
  await page.getByRole('button', { name: 'Save working sets', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Complete every set');
  await page.getByRole('textbox', { name: 'Set 1 weight kg', exact: true }).fill('10');
  await page.getByRole('textbox', { name: 'Set 1 reps', exact: true }).fill('8');
  await page.getByRole('textbox', { name: 'Set 1 reps in reserve', exact: true }).fill('3');
  await page.getByRole('textbox', { name: 'Set 2 weight kg', exact: true }).fill('10');
  await page.getByRole('textbox', { name: 'Set 2 reps', exact: true }).fill('8');
  await page.getByRole('button', { name: 'Set 1 type: working', exact: true }).click();
  await page.getByRole('textbox', { name: 'Exercise session notes' }).fill('Bench setting 3; controlled tempo');
  await page.getByRole('button', { name: 'Save working sets', exact: true }).click();
  await expect(page.getByText(/Saved today/)).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByText('Mon', { exact: true }).click();
  await page
    .getByRole('button', { name: /^Log sets for / })
    .first()
    .click();
  await expect(page.getByRole('textbox', { name: 'Set 1 weight kg', exact: true })).toHaveValue(
    '10',
  );
  await expect(page.getByRole('textbox', { name: 'Exercise session notes' })).toHaveValue('Bench setting 3; controlled tempo');
  await expect(page.getByRole('button', { name: 'Set 1 type: warm-up', exact: true })).toBeVisible();
  await expect(page.getByText('1 working set · 1 warm-up · 8 reps')).toBeVisible();
  await expect(page.getByText('Added weight × reps · 80 kg')).toBeVisible();
  await page.getByRole('textbox', { name: 'Set 1 reps', exact: true }).fill('10');
  await page.getByRole('button', { name: 'Save working sets', exact: true }).click();
  await page
    .getByRole('button', { name: /^Log sets for / })
    .first()
    .click();
  await expect(page.getByRole('textbox', { name: 'Set 1 reps', exact: true })).toHaveValue('10');
  await page.screenshot({
    path: `artifacts/working-sets-${testInfo.project.name}.png`,
    animations: 'disabled',
    fullPage: true,
    scale: 'css',
  });
  await page.getByRole('button', { name: 'Delete today’s set log', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm delete', exact: true }).click();
  await expect(page.getByText(/Saved today/)).toHaveCount(0);
  expect(errors).toEqual([]);
});
