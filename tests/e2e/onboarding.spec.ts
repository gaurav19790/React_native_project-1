import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T12:00:00Z'));
});

test('onboarding validates, resumes, personalizes and persists tracking', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  // Exercise the remote image URL and decoder without depending on the public CDN in CI.
  await page.route('**/exercises/Pushups/*.jpg', route => {
    const photo = new URL(route.request().url()).pathname.split('/').pop();
    if (photo !== '0.jpg' && photo !== '1.jpg') return route.abort();
    return route.fulfill({ path: `tests/fixtures/pushups/${photo}`, contentType: 'image/jpeg' });
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByText('Know your next move.', { exact: true })).toBeVisible();
  await page.screenshot({ path: `artifacts/welcome-${testInfo.project.name}.png`, scale: 'css', fullPage: true });
  await page.getByRole('button', { name: /^(Build my plan →|Explore local demo)$/ }).click();
  await expect(page.getByText('First, let’s meet.')).toBeVisible();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByRole('alert')).toContainText('name');
  await page.getByRole('textbox', { name: 'What should we call you?' }).fill('Alex');
  await page.getByRole('button', { name: 'Date of birth', exact: true }).click();
  await page.getByRole('button', { name: 'Choose birth year' }).click();
  await page.getByRole('button', { name: 'Birth year 1996', exact: true }).click();
  await page.getByRole('button', { name: 'Choose birth month' }).click();
  await page.getByRole('button', { name: 'Birth month June', exact: true }).click();
  await page.getByRole('button', { name: 'Birth date 1996-06-15', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm birth date' }).click();
  await page.getByRole('textbox', { name: 'City', exact: true }).fill('Pune');
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page
    .getByRole('textbox', { name: 'Describe your ideal outcome' })
    .fill('I want to gain muscle and get stronger.');
  await page.getByRole('button', { name: 'Build muscle Get stronger and gain weight' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await expect(page.getByRole('textbox', { name: 'Describe your ideal outcome' })).toHaveValue(
    'I want to gain muscle and get stronger.',
  );
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('textbox', { name: 'Target weight · kg' }).fill('80');
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: 'At home', exact: true }).click();
  await page.getByRole('button', { name: '3', exact: true }).click();
  await page.getByRole('button', { name: '30 min', exact: true }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await page.getByRole('button', { name: 'Continue →' }).click();
  await expect(page.getByText('3 days / week · 30 min · home')).toBeVisible();
  await page.getByText('Meet your next chapter.').scrollIntoViewIfNeeded();
  await page.screenshot({
    path: `artifacts/onboarding-${testInfo.project.name}.png`,
    fullPage: true,
    scale: 'css',
  });
  await page.getByRole('button', { name: 'Start my journey →' }).click();
  await expect(page.getByRole('radio')).toHaveCount(2);
  await page.getByRole('radio', { name: /Annual/ }).click();
  await expect(page.getByRole('radio', { name: /Annual/ })).toHaveAttribute('aria-checked', 'true');
  await page.screenshot({ path: `artifacts/membership-${testInfo.project.name}.png`, scale: 'css', fullPage: true });
  await page.getByRole('button', { name: 'Continue with Starter — free' }).click();
  await expect(page.getByText('Hey, Alex')).toBeVisible();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await expect(page.getByText('Full body', { exact: true })).toBeVisible();
  await expect(page.getByText(/Dumbbell|Cable Row|Bench Press/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Mark workout complete', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Mark workout as not done' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await expect(page.getByRole('button', { name: 'Mark workout as not done' })).toBeVisible();
  await page.getByRole('tab', { name: 'Food' }).click();
  await page.getByRole('button', { name: 'Quick log', exact: true }).click();
  await page.getByRole('textbox', { name: 'Meal name', exact: true }).fill('Homemade lunch');
  await page.getByRole('textbox', { name: 'Meal calories', exact: true }).fill('450');
  await page.getByRole('textbox', { name: 'Meal protein', exact: true }).fill('25');
  await page.getByRole('button', { name: 'Log meal', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Meal name', exact: true })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Remove Homemade lunch' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove Homemade lunch' }).click();
  await expect(page.getByRole('button', { name: 'Remove Homemade lunch' })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByRole('textbox', { name: 'name', exact: true })).toHaveValue('Alex');
  await page.getByRole('tab', { name: 'Workout' }).click();
  await page.getByRole('button', { name: 'Exercise library & workout builder' }).click();
  await page.getByRole('textbox', { name: 'Search exercises' }).fill('Pushups');
  await page.getByRole('button', { name: 'View Pushups', exact: true }).click();
  await expect(page.getByText('How to perform', { exact: true })).toBeVisible();
  await expect(page.getByText('REFERENCE 1 / 2', { exact: true })).toBeVisible();
  await expect(page.getByText('REFERENCE 2 / 2', { exact: true })).toBeVisible();
  await expect
    .poll(
      async () =>
        page
          .locator('img')
          .evaluateAll(
            (images) =>
              images
                .filter((image) => image.getAttribute('src')?.includes('/Pushups/1.jpg'))
                .filter(
                  (image) =>
                    (image as HTMLImageElement).complete &&
                    (image as HTMLImageElement).naturalWidth > 0,
                ).length,
          ),
      { timeout: 30000 },
    )
    .toBeGreaterThanOrEqual(1);
  await expect(page.getByText('Loading reference photo…')).toHaveCount(0);
  await page.screenshot({
    path: `artifacts/exercise-photos-${testInfo.project.name}.png`,
    scale: 'css',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Add to my workout →' }).click();
  await page.getByRole('button', { name: 'My workout (1)', exact: true }).click();
  await page.getByRole('textbox', { name: 'Workout title' }).fill('Weekend strength');
  await page.getByRole('textbox', { name: 'Pushups Reps', exact: true }).fill('12');
  await page.getByRole('button', { name: 'Save & use workout →' }).click();
  await page.getByRole('button', { name: 'Close library' }).click();
  await expect(page.getByText('Weekend strength', { exact: true }).last()).toBeVisible();
  await expect(page.getByText(/3 sets · 12 reps/)).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await expect(page.getByText('Weekend strength', { exact: true }).last()).toBeVisible();
  expect(errors).toEqual([]);
});
