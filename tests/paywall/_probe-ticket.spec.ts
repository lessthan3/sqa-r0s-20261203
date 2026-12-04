// Exploratory probe — Enter Code modal (anonymous) + admin ticket edit view. Read-only.
import { test } from '../../src/fixtures';
import { seedRejectedConsent } from '../../src/pages/CookieBanner';
import { dump } from './_probe-dump';

test('probe enter code (anon)', async ({ openAnonymousPage }) => {
  const page = await openAnonymousPage();
  await seedRejectedConsent(page.context(), '6018a870f23c26002e185161');
  await page.reload();
  await page.getByRole('button', { name: 'Enter Code' }).click();
  await page.waitForTimeout(3000);
  await dump(page, 't01-enter-code');
});

test('probe admin ticket edit', async ({ adminPage: page }) => {
  test.setTimeout(180_000);
  await page.getByTestId('paywallPreviewButton').click();
  await page.getByTestId('editGate').click();
  await page.getByRole('button', { name: 'Paywall Settings' }).click();
  const ticket = page.getByTestId('video-settings-paywall-ticket');
  await ticket.click();
  await page.getByTestId('video-settings-paywall-ticket-add').click();
  await page.locator('[data-testid^="entitlement-row-edit-"]').first().click();
  await page.waitForTimeout(3000);
  await dump(page, 't02-ticket-edit');
});
