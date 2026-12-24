import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    (data) => {
      localStorage.setItem('gymcoach:welcome:v1', 'seen');
      localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(data));
    },
    {
      ...INITIAL_STATE,
      onboardingComplete: true,
      profile: {
        ...DEFAULT_PROFILE,
        name: 'Alex',
        dateOfBirth: '1996-06-15',
        age: 30,
        city: 'Pune',
      },
    },
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
});

test('profile groups preferences and keeps account controls out of personal details', async ({
  page,
}, testInfo) => {
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByRole('textbox', { name: 'name', exact: true })).toHaveValue('Alex');
  await expect(page.getByRole('button', { name: 'Explore Coach Plus options' })).toHaveCount(0);
  await page.screenshot({
    path: `artifacts/profile-dashboard-${testInfo.project.name}.png`,
    fullPage: false,
  });
  await page.getByRole('button', { name: 'Training preferences', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'name', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Advanced', exact: true }).click();
  await page.getByRole('button', { name: 'Nutrition targets', exact: true }).click();
  await expect(page.getByText('Estimated daily targets', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Account & privacy', exact: true }).click();
  await expect(page.getByText('gauravlaunchroom@gmail.com', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Training preferences', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Advanced', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('nutrition actions are visible immediately and cancelling entry does not log a meal', async ({
  page,
}, testInfo) => {
  await page.getByRole('tab', { name: 'Food' }).click();
  const scan = page.getByRole('button', { name: 'Scan food', exact: true });
  const bounds = await scan.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.y + bounds!.height).toBeLessThan(page.viewportSize()!.height - 70);
  await expect(page.getByRole('textbox', { name: 'Meal name', exact: true })).toHaveCount(0);
  await page.screenshot({
    path: `artifacts/nutrition-dashboard-${testInfo.project.name}.png`,
    fullPage: false,
  });
  await scan.click();
  await expect(page.getByText(/Automatic food recognition is unavailable/)).toBeVisible();
  await page.getByRole('button', { name: 'Close meal editor' }).click();
  await page.getByRole('button', { name: 'Add Breakfast', exact: true }).click();
  await page.getByRole('textbox', { name: 'Meal name', exact: true }).fill('Unsaved snack');
  await page.getByRole('button', { name: 'Close meal editor' }).click();
  await expect(page.getByRole('button', { name: 'Remove Unsaved snack' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Quick log', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Meal name', exact: true })).toHaveValue('');
});

test('a failed device write keeps the editor open, retries once and rolls back cancellation', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Food' }).click();
  const failNextMealWrite = async () =>
    page.evaluate(() => {
      const original = Storage.prototype.setItem;
      let fail = true;
      Storage.prototype.setItem = function (key, value) {
        if (fail && key === 'fitform:mvp-state:v1' && value.includes('Storage test')) {
          fail = false;
          throw new Error('Simulated device write failure');
        }
        return original.call(this, key, value);
      };
    });
  await failNextMealWrite();
  await page.getByRole('button', { name: 'Quick log', exact: true }).click();
  await page.getByRole('textbox', { name: 'Meal name', exact: true }).fill('Storage test');
  await page.getByRole('textbox', { name: 'Meal calories', exact: true }).fill('100');
  await page.getByRole('button', { name: 'Log meal', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Meal was not saved to device storage' }),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Meal name', exact: true })).toHaveValue(
    'Storage test',
  );
  await page.getByRole('button', { name: 'Log meal', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Remove Storage test', exact: true })).toHaveCount(
    1,
  );
  await expect(page.getByLabel('100 calories logged')).toBeVisible();
  await failNextMealWrite();
  await page.getByRole('button', { name: 'Edit Storage test', exact: true }).click();
  await page.getByRole('textbox', { name: 'Meal calories', exact: true }).fill('200');
  await page.getByRole('button', { name: 'Save meal changes', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Meal was not saved to device storage' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close meal editor' }).click();
  await expect(page.getByLabel('100 calories logged')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove Storage test', exact: true })).toHaveCount(
    1,
  );
});

test('onboarding preview starts at step one and leaves the profile and real draft intact', async ({
  page,
}) => {
  const savedDraft = JSON.stringify({ profile: { name: 'Existing draft' }, step: 4 });
  await page.evaluate(
    (value) => localStorage.setItem('gymcoach:onboarding:demo', value),
    savedDraft,
  );
  await page.getByRole('tab', { name: 'Profile' }).click();
  await page.getByRole('button', { name: 'View onboarding', exact: true }).click();
  await page.getByRole('button', { name: 'Skip intro', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'What should we call you?', exact: true }),
  ).toHaveValue('Alex');
  await page
    .getByRole('textbox', { name: 'What should we call you?', exact: true })
    .fill('Preview change');
  await page.getByRole('button', { name: 'Continue →', exact: true }).click();
  await page.getByRole('button', { name: 'Close onboarding preview', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'name', exact: true })).toHaveValue('Alex');
  expect(await page.evaluate(() => localStorage.getItem('gymcoach:onboarding:demo'))).toBe(
    savedDraft,
  );
});
