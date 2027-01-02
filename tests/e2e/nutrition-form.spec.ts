import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'));
  await page.addInitScript(
    (data) => {
      localStorage.setItem('gymcoach:welcome:v1', 'seen');
      if (!localStorage.getItem('fitform:mvp-state:v1'))
        localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(data));
    },
    {
      ...INITIAL_STATE,
      onboardingComplete: true,
      profile: {
        ...DEFAULT_PROFILE,
        name: 'Alex',
        dateOfBirth: '1996-06-15',
        city: 'Pune',
        age: 30,
      },
    },
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
});

test('food diary scales portions, edits once, separates days and persists', async ({
  page,
}, testInfo) => {
  await page.getByRole('tab', { name: 'Food' }).click();
  await page.getByRole('button', { name: 'Quick log', exact: true }).click();
  await page.getByRole('textbox', { name: 'Meal name', exact: true }).fill('Home lunch');
  await page.getByRole('textbox', { name: 'Meal calories', exact: true }).fill('225');
  await page.getByRole('textbox', { name: 'Number of portions', exact: true }).fill('2');
  await page.getByRole('textbox', { name: 'Meal protein', exact: true }).fill('12,5');
  await page.getByRole('textbox', { name: 'Meal carbs', exact: true }).fill('30,5');
  await page.getByRole('textbox', { name: 'Meal fat', exact: true }).fill('6,5');
  await page.getByRole('button', { name: 'Log meal', exact: true }).click();
  await expect(page.getByLabel('450 calories logged')).toBeVisible();
  for (const total of ['25g', '61g', '13g']) {
    await expect(page.getByText(total, { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Edit Home lunch', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Meal calories', exact: true })).toHaveValue(
    '225',
  );
  await page.getByRole('textbox', { name: 'Meal calories', exact: true }).fill('300');
  await page.getByRole('button', { name: 'Save meal changes', exact: true }).click();
  await expect(page.getByLabel('600 calories logged')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove Home lunch' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Previous food diary day' }).click();
  await expect(page.getByLabel('0 calories logged')).toBeVisible();
  await page.getByRole('button', { name: 'Next food diary day' }).click();
  await expect(page.getByLabel('600 calories logged')).toBeVisible();
  await page.getByRole('button', { name: 'Food library', exact: true }).click();
  await page.getByRole('button', { name: 'Use food 168878', exact: true }).click();
  await page.getByRole('textbox', { name: 'Number of portions', exact: true }).fill('0.5');
  await page.getByRole('button', { name: 'Log meal', exact: true }).click();
  await expect(page.getByLabel('665 calories logged')).toBeVisible();
  await page.getByText('Your nutrition', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({
    path: `artifacts/qa/screenshots/calorie-diary-${testInfo.project.name}.png`,
    scale: 'css',
    fullPage: true,
  });
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Food' }).click();
  await expect(page.getByLabel('665 calories logged')).toBeVisible();
});

test('failed edits cannot overwrite a meal after cancel and failed removals stay recoverable', async ({ page }) => {
  await page.getByRole('tab', { name: 'Food' }).click();
  const fillMeal = async (name: string, calories: string) => {
    await page.getByRole('textbox', { name: 'Meal name', exact: true }).fill(name);
    await page.getByRole('textbox', { name: 'Meal calories', exact: true }).fill(calories);
    await page.getByRole('button', { name: 'Log meal', exact: true }).click();
  };
  const failNextWrite = () => page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'fitform:mvp-state:v1') {
        Storage.prototype.setItem = original;
        throw new Error('Simulated device storage failure');
      }
      return original.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: 'Quick log', exact: true }).click();
  await fillMeal('Breakfast oats', '150');
  await page.getByRole('button', { name: 'Edit Breakfast oats', exact: true }).click();
  await page.getByRole('textbox', { name: 'Meal calories', exact: true }).fill('300');
  await failNextWrite();
  await page.getByRole('button', { name: 'Save meal changes', exact: true }).click();
  await expect(page.getByText(/Meal was not saved to device storage/)).toBeVisible();
  await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  await fillMeal('Berries', '50');
  await expect(page.getByLabel('200 calories logged', { exact: true })).toBeVisible();

  const remove = page.getByRole('button', { name: 'Remove Berries', exact: true });
  await failNextWrite();
  await remove.click();
  await expect(page.getByText(/Meal could not be removed/)).toBeVisible();
  await expect(remove).toBeVisible();
  await expect(page.getByLabel('200 calories logged', { exact: true })).toBeVisible();
  await remove.click();
  await expect(page.getByLabel('150 calories logged', { exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!).meals.length,
  )).toBe(1);
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Food' }).click();
  await expect(page.getByLabel('150 calories logged', { exact: true })).toBeVisible();
  await expect(remove).toHaveCount(0);
});

test('photo selection is local and disabled AI makes no remote request', async ({ page }) => {
  const remoteRequests: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('vision-assistant') || req.url().includes('api.openai.com'))
      remoteRequests.push(req.url());
  });
  await page.getByRole('tab', { name: 'Food' }).click();
  await page.getByRole('button', { name: 'Scan food', exact: true }).click();
  const choosing = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Upload photo', exact: true }).click();
  const picker = await choosing;
  await picker.setFiles({
    name: 'meal.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1Z8AAAAASUVORK5CYII=',
      'base64',
    ),
  });
  await expect(page.getByRole('img', { name: 'Photo selected for review' })).toBeVisible();
  await expect(page.getByText(/Automatic food recognition is unavailable/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Estimate this meal with AI' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Enter nutrition manually' }).click();
  await expect(page.getByRole('textbox', { name: 'Meal calories', exact: true })).toBeVisible();
  expect(remoteRequests).toEqual([]);
});

test('form guide explains corrections and never fabricates a live score on web', async ({
  page,
}, testInfo) => {
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByRole('button', { name: 'Check my form', exact: true }).click();
  await page.getByRole('button', { name: 'Learn Squat', exact: true }).click();
  await page.getByRole('button', { name: 'Open live technique cues', exact: true }).click();
  await expect(page.getByText('Understand your form.', { exact: true })).toBeVisible();
  await expect(page.getByText('No live assessment yet', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Choose exercise', exact: true }).click();
  await page.getByRole('button', { name: 'Push-up', exact: true }).click();
  await page.getByRole('button', { name: 'Technique guide & photos', exact: true }).click();
  await page.getByRole('button', { name: 'Intermediate', exact: true }).click();
  await expect(
    page.getByText('Hips drifting away from the body line', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Live camera guidance on mobile', { exact: true })).toBeVisible();
  await expect(page.getByText('94%', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'I feel pain · stop practice', exact: true }).click();
  await expect(page.getByText('Stop the set if you have pain', { exact: true })).toBeVisible();
  await page.getByText('Understand your form.', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({
    path: `artifacts/qa/screenshots/form-guide-${testInfo.project.name}.png`,
    scale: 'css',
    fullPage: true,
  });
});
