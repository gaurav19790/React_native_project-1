import { test, expect } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test('goal and target changes apply once on Save and remain usable after reopening', async ({page}) => {
  await page.addInitScript(state => {
    localStorage.setItem('gymcoach:welcome:v1','seen');
    if(!localStorage.getItem('fitform:mvp-state:v1')) localStorage.setItem('fitform:mvp-state:v1',JSON.stringify(state));
  },{...INITIAL_STATE,onboardingComplete:true,profile:{...DEFAULT_PROFILE,name:'Profile QA',city:'Pune',dateOfBirth:'1996-06-15',weightKg:83,targetWeightKg:70,fitnessGoal:'lean_muscle'}});
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await page.goto('/');
  await button('Explore local demo').click();
  await page.getByRole('tab',{name:'Profile',exact:true}).click();
  await button('Training preferences').click();
  await button('Build muscle').click();
  await expect(page.getByRole('alert')).toContainText('target above');
  await expect(button('Save profile')).toBeDisabled();
  let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!));
  expect(saved.profile.fitnessGoal).toBe('lean_muscle');
  await page.getByRole('textbox',{name:'Target weight',exact:true}).fill('90');
  await button('Save profile').click();
  await expect(page.getByText('Profile saved. Your plan is updated.',{exact:true})).toBeVisible();
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fitform:mvp-state:v1')!));
  expect(saved.profile).toMatchObject({fitnessGoal:'bulking',weightKg:83,targetWeightKg:90});
  expect(saved.weighIns).toHaveLength(1);
  await page.reload();
  await button('Explore local demo').click();
  await page.getByRole('tab',{name:'Profile',exact:true}).click();
  await button('Training preferences').click();
  await expect(page.getByRole('textbox',{name:'Target weight',exact:true})).toHaveValue('90');
  await page.getByRole('tab',{name:'Workout',exact:true}).click();
  await expect(button('Warm-up and session guidance')).toHaveCount(0);
  await expect(button('Workout tips')).toHaveCount(0);
});
