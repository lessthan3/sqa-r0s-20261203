// tests/paywall/rental.spec.ts
//
// Rental ("Rent"), end to end: a brand-new viewer signs up from the paywall,
// rents the video with the Stripe test card, and can watch; access persists
// across a reload and a fresh login.
//
// Not covered here: rental EXPIRY (start-watching window / rental period
// running out). The shortest configurable period is far longer than a test,
// so expiry needs a backend clock or entitlement-expiry hook — open question
// for the team.
//
// Product setup (admin) runs once in tests/paywall/paywall.setup.ts.

import { test } from '../../src/fixtures';
import { formatPrice } from '../../src/test-data/paywall';

test('viewer rents the video and can watch it', async ({
  paywallCatalog,
  newPaywallViewer,
  signInAsViewer,
}) => {
  test.setTimeout(240_000);
  const { checkoutLabel, price } = paywallCatalog.rental;
  const viewer = await newPaywallViewer();

  await test.step('non-entitled viewer is gated', async () => {
    await viewer.paywall.expectLocked();
  });

  await test.step('sign up and rent with the test card', async () => {
    await viewer.signUpFromPaywall();
    await viewer.buy(checkoutLabel, formatPrice(price));
  });

  await test.step('video plays after renting', async () => {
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
});
