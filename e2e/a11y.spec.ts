import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { addFamilyRole, addVolunteerRole, en, raiseSOS, startAsSenior } from './helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function scan(page: Page, where: string) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300); // let entrance animations settle so colours are final
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n    ')}`);
  expect(report, `axe violations on ${where}`).toEqual([]);
}

test('sign-in and onboarding screens', async ({ page }) => {
  await page.goto('/welcome');
  await scan(page, '/welcome');
  await page.getByLabel(en.welcome.phone).fill('9876543210');
  await page.getByRole('button', { name: en.welcome.continueMobile }).click();
  await scan(page, '/verify');
  await page.getByRole('button', { name: en.verify.continueDevice }).click();
  await scan(page, '/roles');
  await page.getByRole('button', { name: new RegExp(en.roles.senior) }).click();
  for (const step of [1, 2, 3, 4, 5, 6, 7]) {
    await page.goto(`/onboarding/${step}`);
    await scan(page, `/onboarding/${step}`);
  }
});

test('senior pages', async ({ page }) => {
  await startAsSenior(page);
  for (const path of ['/senior', '/senior/medicines', '/senior/appointments', '/senior/health', '/senior/circle', '/senior/doctors', '/senior/more', '/senior/profile', '/voice', '/schemes', '/help', '/settings']) {
    await page.goto(path);
    await scan(page, path);
  }
});

test('senior dialogs and alert states', async ({ page }) => {
  await startAsSenior(page);
  await page.getByRole('button', { name: en.sos.button }).click();
  await scan(page, 'SOS dialog');
  await page.keyboard.press('Escape');
  await page.goto('/senior/medicines');
  await page.getByRole('button', { name: en.meds.add }).first().click();
  await scan(page, 'add medicine dialog');
  await page.keyboard.press('Escape');
  await page.goto('/senior');
  await raiseSOS(page);
  await scan(page, 'senior home with active alert');
});

test('family and volunteer pages during an alert', async ({ page }) => {
  await startAsSenior(page);
  await raiseSOS(page);
  await addFamilyRole(page);
  for (const path of ['/family', '/family/safety', '/family/health', '/family/circle', '/family/reports']) {
    await page.goto(path);
    await scan(page, path);
  }
  await addVolunteerRole(page);
  await page.goto('/family');
  await page.getByRole('button', { name: en.incident.assign }).click();
  await scan(page, 'assign volunteer dialog');
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('radio', { name: /Karma Bhutia/ }).check();
  await dlg.getByRole('button', { name: en.incident.send }).click();
  for (const path of ['/volunteer', '/volunteer/requests']) {
    await page.goto(path);
    await scan(page, path);
  }
  await page.getByRole('button', { name: en.volunteer.accept }).click();
  await scan(page, 'visit detail');
  await page.goto('/volunteer/visits');
  await scan(page, '/volunteer/visits');
});

test('Hindi, Nepali, high contrast and extra-large text', async ({ page }) => {
  await startAsSenior(page);
  for (const lang of ['hi', 'ne'] as const) {
    await page.evaluate((l) => {
      const k = 'parvah-prefs';
      const v = JSON.parse(localStorage.getItem(k) ?? '{"state":{},"version":0}');
      v.state.language = l;
      localStorage.setItem(k, JSON.stringify(v));
    }, lang);
    for (const path of ['/senior', '/settings', '/help']) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await scan(page, `${path} (${lang})`);
    }
  }
  await page.evaluate(() => {
    const k = 'parvah-prefs';
    const v = JSON.parse(localStorage.getItem(k)!);
    Object.assign(v.state, { language: 'en', contrast: 'high', textSize: 'xl' });
    localStorage.setItem(k, JSON.stringify(v));
  });
  for (const path of ['/senior', '/settings']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
    await scan(page, `${path} (high contrast, xl)`);
  }
});

test('keyboard: skip link reaches main content', async ({ page }) => {
  await startAsSenior(page);
  await expect(page.getByRole('button', { name: en.checkin.button })).toBeVisible(); // page settled before the first Tab
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: en.nav.skipToContent });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});
