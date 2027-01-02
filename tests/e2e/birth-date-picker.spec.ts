import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'));
  await page.addInitScript(
    (state) => {
      localStorage.setItem('gymcoach:welcome:v1', 'seen');
      localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
    },
    {
      ...INITIAL_STATE,
      onboardingComplete: true,
      profile: {
        ...DEFAULT_PROFILE,
        name: 'Calendar test',
        city: 'Pune',
        dateOfBirth: '1996-06-15',
      },
    },
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Profile' }).click();
  await page.getByRole('button', { name: 'Personal details', exact: true }).click();
});

test('calendar supports leap days, clamps invalid month days and cancels without changing birth date', async ({
  page,
}) => {
  const field = page.getByRole('button', { name: 'Date of birth', exact: true });
  await field.click();
  await page.getByRole('button', { name: 'Choose birth month' }).click();
  await page.getByRole('button', { name: 'Birth month February', exact: true }).click();
  await page.getByRole('button', { name: 'Birth date 1996-02-29', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm birth date' }).click();
  await expect(field).toContainText('29 February 1996');
  await field.click();
  await page.getByRole('button', { name: 'Choose birth year' }).click();
  await page.getByRole('button', { name: 'Birth year 1997', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Birth date 1997-02-29', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText('28 February 1997', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel birth date' }).click();
  await expect(field).toContainText('29 February 1996');
});

test('future days and months cannot be selected', async ({ page }) => {
  await page.getByRole('button', { name: 'Date of birth', exact: true }).click();
  await page.getByRole('button', { name: 'Choose birth year' }).click();
  await page.getByRole('button', { name: 'Birth year 2026', exact: true }).click();
  await page.getByRole('button', { name: 'Choose birth month' }).click();
  await expect(
    page.getByRole('button', { name: 'Birth month December', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Birth month November', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Next month', exact: true })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Birth date 2026-11-21', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel birth date' }).click();
  await expect(page.getByRole('button', { name: 'Date of birth', exact: true })).toContainText(
    '15 June 1996',
  );
});
