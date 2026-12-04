// tests/paywall/ticket.spec.ts
//
// Ticket, end to end: setup creates a run-unique ticket and attaches it to
// the video ("Included with Ticket"). The video's checkout does NOT offer
// tickets ("this option will not be visible in the checkout flow"), so the
// viewer must buy the ticket elsewhere and then redeem it here.
//
// OPEN QUESTION (for the interviewer): where does a viewer buy a ticket, and
// what does "redeem" mean? Candidates seen in the product:
//   * the paywall's "Have an access code? Enter Code" form, and
//   * "Purchased ticket with a different account? Switch Account",
//     suggesting purchase on another page/channel gate.
// The purchase/redeem steps stay test.fixme until that's answered; the
// gating assertion below runs today.

import { test } from '../../src/fixtures';

test('viewer without the ticket is gated and is not offered it in checkout', async ({
  paywallCatalog,
  newPaywallViewer,
}) => {
  test.setTimeout(180_000);
  const viewer = await newPaywallViewer();
  await viewer.paywall.expectLocked();
  await viewer.signUpFromPaywall();
  await test.expect(viewer.checkout.option(paywallCatalog.ticket.name)).toHaveCount(0);
});

test.fixme('viewer buys the ticket, redeems it, and can watch', async () => {
  // Blocked on the open question in the header: purchase location and the
  // redeem mechanism. Expected shape once known:
  //   1. newPaywallViewer() → buy ticket <wherever tickets are sold>
  //   2. redeem on this video (Enter Code / automatic on login)
  //   3. paywall.expectEntitled() → watchAndExpectPlayback()
  //   4. reload + signInAsViewer() persistence, as in the other specs
});
