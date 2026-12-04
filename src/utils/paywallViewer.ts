// src/utils/paywallViewer.ts
//
// A viewer actor for paywall specs: one browser page + the account it owns,
// with the multi-step journeys (sign up from the paywall, buy a product)
// composed from the page objects. Specs read as the journey; selectors stay
// in src/pages.

import { expect, type Page } from 'patchright/test';
import { AuthModal } from '../pages/AuthModal';
import { Checkout } from '../pages/paywall/Checkout';
import { VideoPaywall } from '../pages/paywall/VideoPaywall';
import {
  BILLING_ADDRESS,
  STRIPE_TEST_CARD,
  type ViewerCredentials,
} from '../test-data/paywall';

export class PaywallViewer {
  readonly paywall: VideoPaywall;
  readonly checkout: Checkout;
  readonly auth: AuthModal;

  constructor(
    readonly page: Page,
    readonly credentials: ViewerCredentials,
  ) {
    this.paywall = new VideoPaywall(page);
    this.checkout = new Checkout(page);
    this.auth = new AuthModal(page);
  }

  /**
   * Anonymous viewer hits "Get Access", creates an account in the auth
   * modal, and lands in checkout (the site opens it straight after sign-up).
   */
  async signUpFromPaywall(): Promise<void> {
    await this.paywall.getAccess();
    await this.auth.register(this.credentials);
    await this.checkout.waitForOpen();
  }

  /** Pick a purchase option, pay with the Stripe test card, assert the receipt. */
  async buy(optionLabel: string, price: string): Promise<void> {
    await this.checkout.expectOption(optionLabel, price);
    await this.checkout.choose(optionLabel);
    await this.checkout.fillBillingAddress(BILLING_ADDRESS);
    await this.checkout.fillCard(STRIPE_TEST_CARD);
    await this.checkout.completePurchase();
    await expect(this.checkout.receiptSummary).toContainText(price);
    await expect(this.checkout.receiptSummary).toContainText(STRIPE_TEST_CARD.number.slice(-4));
  }

  /** From the receipt, go to the video and prove it plays. */
  async watchFromReceipt(): Promise<void> {
    await this.checkout.receiptWatchNow.click();
    await this.paywall.expectPlayback();
  }

  /** Reload the page: the entitlement must survive, and the video must play. */
  async expectAccessAfterReload(): Promise<void> {
    await this.page.reload();
    await this.paywall.expectEntitled();
    await this.paywall.watchAndExpectPlayback();
  }
}
