// tests/paywall/membership.spec.ts
//
// Membership, end to end: setup creates a run-unique monthly membership and
// attaches it to the video ("Included with Membership"). A brand-new viewer
// signs up from the paywall, subscribes to that membership in checkout with
// the Stripe test card, and can watch; access persists across a reload and a
// fresh login.
//
// Not covered here: cancellation / lapse (viewer cancels, admin revokes, or
// billing period ends) — needs a revoke path or backend clock; follow-up.
//
// Product setup (admin) runs once in tests/paywall/paywall.setup.ts.

import { test } from '../../src/fixtures';
import { formatPrice } from '../../src/test-data/paywall';

test('viewer subscribes to the membership and can watch', async ({
  paywallCatalog,
  newPaywallViewer,
  signInAsViewer,
}) => {
  test.setTimeout(240_000);
  const { name, price } = paywallCatalog.membership;
  const viewer = await newPaywallViewer();

  await test.step('non-entitled viewer is gated', async () => {
    await viewer.paywall.expectLocked();
  });

  await test.step('sign up and subscribe with the test card', async () => {
    await viewer.signUpFromPaywall();
    // Assumption (not yet observed live): the membership is offered in
    // checkout as a radio labelled with the membership's name.
    await viewer.buy(name, formatPrice(price));
  });

  await test.step('video plays after subscribing', async () => {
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
