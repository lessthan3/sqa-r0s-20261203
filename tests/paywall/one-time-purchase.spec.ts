// tests/paywall/one-time-purchase.spec.ts
//
// One-time purchase ("Buy"), end to end: a brand-new viewer hits the paywall,
// signs up from it, buys the video with the Stripe test card, and can watch.
// Access must persist across a reload AND a fresh login in a separate
// browser — the entitlement belongs to the account, not the session.
//
// Product setup (admin) runs once in tests/paywall/paywall.setup.ts.

import { test, expect } from '../../src/fixtures';
import { formatPrice } from '../../src/test-data/paywall';

test('viewer buys the video once and keeps access', async ({
  paywallCatalog,
  newPaywallViewer,
  signInAsViewer,
}) => {
  test.setTimeout(240_000);
  const { checkoutLabel, price } = paywallCatalog.oneTimePurchase;
  const viewer = await newPaywallViewer();

  await test.step('non-entitled viewer is gated', async () => {
    await viewer.paywall.expectLocked();
  });

  await test.step('sign up and buy with the test card', async () => {
    await viewer.signUpFromPaywall();
    await viewer.buy(checkoutLabel, formatPrice(price));
  });

  await test.step('video plays after purchase', async () => {
    await viewer.watchFromReceipt();
  });

  await test.step('access survives a reload', async () => {
    await viewer.expectAccessAfterReload();
  });

  await test.step('access survives a fresh login in a new browser', async () => {
    const again = await signInAsViewer(viewer.credentials);
    await again.paywall.expectEntitled();
    await again.paywall.watchAndExpectPlayback();
  });

  expect(test.info().errors).toHaveLength(0);
});
