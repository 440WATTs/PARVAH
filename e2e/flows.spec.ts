import { expect, test } from '@playwright/test';
import { addFamilyRole, addVolunteerRole, en, raiseSOS, startAsSenior, waitForOfflineReady } from './helpers';

test('senior checks in once; a second tap within a minute is not recorded again', async ({ page }) => {
  await startAsSenior(page);
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible();
  await page.getByRole('button', { name: en.checkin.button }).click();
  await expect(page.getByText(en.checkin.done)).toBeVisible();
  await expect(page.getByText(en.checkin.doneShared)).toBeVisible();
  await page.getByRole('button', { name: en.checkin.again }).click();
  await expect(page.getByText(en.checkin.duplicate)).toBeVisible();
});

test('help request → family acknowledges → volunteer visits → family resolves', async ({ page }) => {
  await startAsSenior(page);
  await raiseSOS(page);
  // Honest about what was not sent.
  await expect(page.getByText(en.sos.externalNote)).toBeVisible();

  await addFamilyRole(page);
  await expect(page.getByText(en.family.status.assistance_requested).first()).toBeVisible();
  await page.getByRole('button', { name: en.incident.acknowledge }).click();
  await expect(page.getByText(en.incident.acknowledgedToast)).toBeVisible();

  await addVolunteerRole(page);
  await page.goto('/family');
  await page.getByRole('button', { name: en.incident.assign }).click();
  const assign = page.getByRole('dialog');
  await assign.getByRole('radio', { name: /Karma Bhutia/ }).check();
  await assign.getByRole('button', { name: en.incident.send }).click();

  await page.goto('/volunteer/requests');
  const request = page.getByRole('main');
  await expect(request.getByText('Please check on Maya at home.')).toBeVisible();
  // Volunteers never see health data.
  await expect(request.getByText(/Hypertension|Diabetes|Amlodipine/)).toHaveCount(0);
  await page.getByRole('button', { name: en.volunteer.accept }).click();

  // Completing needs arrival first.
  await expect(page.getByRole('button', { name: en.volunteer.complete })).toBeDisabled();
  await page.getByRole('button', { name: en.volunteer.arrived }).click();
  await page.getByRole('checkbox', { name: en.volunteer.check.reached }).check();
  await page.getByRole('checkbox', { name: en.volunteer.check.contact }).check();
  await page.getByLabel(en.volunteer.outcome).selectOption('safe_well');
  await page.getByRole('button', { name: en.volunteer.complete }).click();
  await expect(page.getByText(en.volunteer.completedToast)).toBeVisible();

  await page.goto('/family/safety');
  await expect(page.getByRole('heading', { name: en.family.safety })).toBeVisible();
  const show = page.getByRole('button', { name: /Show timeline/ });
  if (await show.count()) await show.first().click(); // open by default for active alerts
  for (const line of [
    'Maya Devi Sharma asked for help from PARVAH',
    'Rohan Sharma acknowledged the alert',
    'Rohan Sharma asked Karma Bhutia to visit',
    'Karma Bhutia accepted the visit',
    'Karma Bhutia arrived at the home',
    'Karma Bhutia completed the visit: Safe and well',
  ]) await expect(page.getByText(line)).toBeVisible();

  await page.getByRole('button', { name: en.incident.resolve, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: en.incident.resolve, exact: true }).click();
  await expect(page.getByText(en.incident.resolved).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: en.family.activeIncidents })).toHaveCount(0);
  await page.goto('/family');
  await expect(page.getByRole('heading', { name: en.family.overview })).toBeVisible();
  await expect(page.getByText(en.family.status.assistance_requested)).toHaveCount(0);
});

test('offline check-in is queued, hidden from family, and shared on reconnect', async ({ page, context }) => {
  await startAsSenior(page);
  await addFamilyRole(page);
  await page.goto('/senior');
  await expect(page.getByRole('button', { name: en.checkin.button })).toBeVisible();
  await waitForOfflineReady(page);

  await context.setOffline(true);
  await expect(page.getByRole('button', { name: /Offline/ }).first()).toBeVisible();
  await page.getByRole('button', { name: en.checkin.button }).click();
  await expect(page.getByText(en.checkin.donePending)).toBeVisible();
  await expect(page.getByText('1 waiting to share').first()).toBeVisible();

  // Client-side navigation: a full page load would need the network.
  await page.evaluate(() => { history.pushState({}, '', '/family'); dispatchEvent(new PopStateEvent('popstate')); });
  await expect(page.getByRole('heading', { name: en.family.overview })).toBeVisible();
  await expect(page.getByText(en.family.status.checked_in)).toHaveCount(0);

  await context.setOffline(false);
  await expect(page.getByText(en.family.status.checked_in).first()).toBeVisible();
});

test('medicine with no answer is "Not confirmed", never "Missed"', async ({ page }) => {
  // Fixed afternoon clock, so the 00:01 dose below is always well past, whenever the suite runs.
  const today = new Date();
  today.setHours(14, 0, 0, 0);
  await page.clock.setFixedTime(today);
  await startAsSenior(page);
  await page.goto('/senior/medicines');
  await page.getByRole('button', { name: en.meds.add }).first().click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel(en.meds.name).fill('Amlodipine');
  await dlg.getByLabel(`${en.meds.times} 1`).fill('00:01'); // 14 hours before the fixed clock
  await dlg.getByRole('button', { name: en.common.save }).click();
  await expect(page.getByText(en.meds.status.not_confirmed).first()).toBeVisible();
  await expect(page.getByText('Missed', { exact: true })).toHaveCount(0);
  await expect(page.getByText(en.meds.notConfirmedHint).first()).toBeVisible();
});

test.describe('small phones', () => {
  test.use({ viewport: { width: 320, height: 700 } });
  test('no page scrolls sideways at 320px', async ({ page }) => {
    await startAsSenior(page);
    await addFamilyRole(page);
    await addVolunteerRole(page);
    for (const path of ['/senior', '/senior/medicines', '/senior/health', '/senior/circle', '/senior/more', '/family', '/family/safety', '/family/health', '/volunteer', '/schemes', '/voice', '/help', '/settings']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw, `${path} overflows`).toBeLessThanOrEqual(cw);
    }
  });
});

test('after one visit, the app opens and changes pages with no internet', async ({ page, context }) => {
  await startAsSenior(page);
  await waitForOfflineReady(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: en.checkin.button })).toBeVisible();
  // A page never opened before still loads: every chunk was cached on install.
  await page.goto('/schemes');
  await expect(page.getByRole('heading', { name: en.schemes.title })).toBeVisible();
  await page.goto('/senior/health');
  await expect(page.getByRole('heading', { name: en.health.title })).toBeVisible();
});
