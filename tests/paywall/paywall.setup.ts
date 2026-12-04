// tests/paywall/paywall.setup.ts
//
// Admin flow, run once before the viewer specs (project `paywall-setup`).
//
// Configures the video under test with all four entitlement types at once —
// one-time purchase, rental, a NEW membership and a NEW ticket (created on
// the spot in the catalog, run-unique names) — saves, and verifies the setup
// holds: a reload shows every option still configured, and a fresh anonymous
// viewer hits the paywall instead of playback.
//
// All four live on the one video, so each viewer spec picks its product out
// of the same checkout. The catalog is handed to the specs via
// .auth/paywall-catalog.json (see src/test-data/paywall.ts).

import { test as setup, expect } from '../../src/fixtures';
import { VideoPaywallSettings } from '../../src/pages/paywall/VideoPaywallSettings';
import { VideoPaywall } from '../../src/pages/paywall/VideoPaywall';
import { seedRejectedConsent } from '../../src/pages/CookieBanner';
import { buildPaywallCatalog, writeCatalog } from '../../src/test-data/paywall';
import { testData } from '../../src/test-data';
import { paywallVideoUrl } from '../../src/utils/urls';

setup('admin configures one-time, rental, membership and ticket entitlements', async ({
  adminPage,
  openAnonymousPage,
}) => {
  setup.setTimeout(240_000);
  const catalog = buildPaywallCatalog();

  await setup.step('configure every entitlement type and save', async () => {
    await adminPage.goto(paywallVideoUrl());
    const settings = new VideoPaywallSettings(adminPage);
    await settings.open();
    await settings.configureOneTimePurchase(catalog.oneTimePurchase.price);
    await settings.configureRental(catalog.rental);
    await settings.attachNewMembership(catalog.membership);
    await settings.attachNewTicket(catalog.ticket);
    await settings.save();
  });

  await setup.step('configuration persists across a reload', async () => {
    await adminPage.reload();
    const settings = new VideoPaywallSettings(adminPage);
    await settings.open();
    for (const option of ['one-time-purchase', 'rental', 'membership', 'ticket'] as const) {
      await expect.soft(settings.checkbox(option), option).toHaveAttribute('aria-checked', 'true');
    }
    await expect
      .soft(settings.section('one-time-purchase').getByTestId('priceInput-0'))
      .toHaveValue(String(catalog.oneTimePurchase.price));
    await expect
      .soft(settings.section('rental').getByTestId('priceInput-0'))
      .toHaveValue(String(catalog.rental.price));
    await expect.soft(settings.attached('membership')).toContainText(catalog.membership.name);
    await expect.soft(settings.attached('ticket')).toContainText(catalog.ticket.name);
    expect(setup.info().errors, 'saved configuration must persist').toHaveLength(0);
  });

  await setup.step('a non-entitled viewer hits the paywall', async () => {
    const page = await openAnonymousPage();
    await seedRejectedConsent(page.context(), testData.siteId);
    await page.goto(paywallVideoUrl());
    await new VideoPaywall(page).expectLocked();
  });

  writeCatalog(catalog);
});
