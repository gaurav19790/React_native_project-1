import { expect, test } from '@playwright/test';
test.skip(process.env.EXPO_PUBLIC_LOCAL_PREVIEW === 'true', 'Customer export required.');
test('welcome signup and login require an account and expose no guest option', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Explore local demo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue tour →', exact: true }).click();
  await page.getByRole('button', { name: 'Continue tour →', exact: true }).click();
  await page.getByRole('button', { name: 'Create account →', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Email address', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Workout' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Explore local demo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Explore local demo' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Workout' })).toHaveCount(0);
});
