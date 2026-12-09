import { expect, type Page } from '@playwright/test';
import en from '../src/i18n/en';

export { en };

/** Signs in on this device and creates the senior workspace with just a name. */
export async function startAsSenior(page: Page, fullName = 'Maya Devi Sharma') {
  await page.goto('/');
  await page.getByLabel(en.welcome.phone).fill('9876543210');
  await page.getByRole('button', { name: en.welcome.continueMobile }).click();
  // No OTP provider is connected: the app must say so and offer to continue.
  await expect(page.getByText(en.verify.unavailableTitle)).toBeVisible();
  await page.getByRole('button', { name: en.verify.continueDevice }).click();
  await page.getByRole('button', { name: new RegExp(en.roles.senior) }).click();
  await page.getByLabel(en.personal.fullName).fill(fullName);
  await page.waitForTimeout(400); // onboarding autosaves on change
  await page.getByRole('button', { name: en.onboarding.finishLater }).click();
  await expect(page).toHaveURL(/\/senior$/);
}

export async function addFamilyRole(page: Page, name = 'Rohan Sharma') {
  await page.goto('/roles');
  await page.getByRole('button', { name: new RegExp(en.roles.family) }).click();
  await page.getByLabel(en.family.name).fill(name);
  await page.getByLabel(en.family.relationship).selectOption('son');
  await page.getByRole('button', { name: en.family.go }).click();
  await expect(page).toHaveURL(/\/family$/);
}

export async function addVolunteerRole(page: Page, name = 'Karma Bhutia') {
  await page.goto('/roles');
  await page.getByRole('button', { name: new RegExp(en.roles.volunteer) }).click();
  await page.getByLabel(en.volunteer.name).fill(name);
  await page.getByLabel(en.volunteer.ward).fill('Ward 4');
  await page.getByLabel(en.volunteer.village).fill('Temi');
  await page.getByRole('button', { name: en.volunteer.go }).click();
  await expect(page).toHaveURL(/\/volunteer$/);
}

export async function raiseSOS(page: Page) {
  await page.getByRole('button', { name: en.sos.button }).click();
  await page.getByRole('button', { name: new RegExp(en.sos.alertCircle) }).click();
  await page.getByRole('button', { name: en.sos.sendNow }).click();
  await expect(page.getByText(en.sos.sentTitle)).toBeVisible();
}

/** Waits until the service worker controls the page, i.e. the app is cached for offline use. */
export async function waitForOfflineReady(page: Page) {
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
}
