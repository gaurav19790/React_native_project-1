import { expect, test, type Locator } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

async function readable(field: Locator, placeholder = false) {
  await expect(field).toBeVisible();
  const ratio = await field.evaluate((element, showPlaceholder) => {
    const luminance = (color: string) => {
      const channels = color.match(/[\d.]+/g)!.slice(0, 3).map(value => {
        const x = Number(value) / 255;
        return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    };
    const foreground = getComputedStyle(element, showPlaceholder ? '::placeholder' : null);
    let parent: Element | null = element;
    let background = getComputedStyle(parent).backgroundColor;
    while (parent && (background === 'rgba(0, 0, 0, 0)' || background === 'transparent')) {
      parent = parent.parentElement;
      if (parent) background = getComputedStyle(parent).backgroundColor;
    }
    const a = luminance(foreground.color);
    const b = luminance(background);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }, placeholder);
  expect(ratio).toBeGreaterThanOrEqual(4.5);
}

test('the dashboard muscle picker opens matching exercises and keeps the workout draft', async ({ page }, info) => {
  await page.addInitScript(state => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, {
    ...INITIAL_STATE, onboardingComplete: true,
    profile: { ...DEFAULT_PROFILE, name: 'Alex', city: 'Pune', dateOfBirth: '1996-06-15', age: 30 },
  });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await page.getByRole('button', { name: /Explore local demo/ }).click();
  const biceps = page.getByRole('button', { name: /^Avatar biceps/ }).first();
  await expect(biceps).toBeVisible();
  await expect(button('Choose a muscle')).toHaveCount(0);
  await expect(page.getByText('Choose a muscle', { exact: true })).toBeVisible();
  await biceps.scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('img[src*="muscle-guide"]').evaluateAll(images =>
    images.some(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await page.screenshot({ path: `artifacts/qa/screenshots/arm-picker-${info.project.name}.png`, scale: 'css' });
  await biceps.click();
  await expect(page.getByText('biceps exercises', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Add / }).first().click();
  await expect(button('My workout (1)')).toBeVisible();
  await button('Close library').click();
  await button('Back').click();
  await page.getByRole('button', { name: /^Avatar triceps/ }).first().click();
  await expect(page.getByText('triceps exercises', { exact: true })).toBeVisible();
  await expect(button('My workout (1)')).toBeVisible();
  await button('Browse all exercises').click();
  await expect(page.getByText('Muscle group', { exact: true })).toBeVisible();
});

test('the system theme and saved preferences keep profile, food and set inputs readable', async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(state => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, {
    ...INITIAL_STATE, onboardingComplete: true,
    profile: { ...DEFAULT_PROFILE, name: 'Alex', city: 'Pune', dateOfBirth: '1996-06-15', age: 30 },
  });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const tab = (name: string) => page.getByRole('tab', { name, exact: true });
  const field = page.getByRole('textbox', { name: 'name', exact: true });
  const capture = (name: string) => page.screenshot({ path: `artifacts/qa/screenshots/${name}-${info.project.name}.png`, scale: 'css' });
  await page.goto('/');
  await page.getByRole('button', { name: /Explore local demo/ }).click();
  await tab('Profile').click();
  await expect(field).toHaveCSS('color', 'rgb(241, 246, 238)');
  await readable(field);
  await capture('profile-dark');
  await tab('Food').click();
  await capture('food-dark');
  await button('Quick log').click();
  await readable(page.getByRole('textbox', { name: 'Meal name', exact: true }));
  await button('Close meal editor').click();
  await tab('Workout').click();
  await page.getByText('Mon', { exact: true }).click();
  await capture('workout-dark');
  await page.getByRole('button', { name: /^Log sets for / }).first().click();
  await readable(page.getByLabel('Set 1 reps', { exact: true }), true);
  await capture('exercise-dark');
  await button('Close set log').click();
  await tab('Profile').click();
  await button('Light').click();
  await expect(field).toHaveCSS('color', 'rgb(21, 32, 25)');
  await readable(field);
  await page.reload();
  await page.getByRole('button', { name: /Explore local demo/ }).click();
  await tab('Profile').click();
  await expect(field).toHaveCSS('color', 'rgb(21, 32, 25)');
  await button('System').click();
  await expect(field).toHaveCSS('color', 'rgb(241, 246, 238)');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(field).toHaveCSS('color', 'rgb(21, 32, 25)');
});
