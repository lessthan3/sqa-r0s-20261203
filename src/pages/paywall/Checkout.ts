// src/pages/paywall/Checkout.ts
//
// The checkout side panel opened from the paywall's "Get Access" (after the
// viewer is signed in). Mapped 2026-12-04:
//
//   * purchase options — a radiogroup; each `role=radio` is named by its
//     label ("Buy", "Rent", a membership name) and its parent row carries
//     the price text ("EUR €5.00").
//   * billing — Name, Country (combobox), State (appears once a country
//     with states is picked), Zip.
//   * card — Stripe Payment Element. It mounts ONLY after the billing
//     address is complete, in an iframe titled "Secure payment input frame"
//     with inputs name=number / expiry / cvc. Clicking "Complete Purchase"
//     before it mounts fails with "Your card number is incomplete".
//   * success — receipt modal `vod-receipt-*` ("Thank you for your
//     purchase!", card ending, line items) with a "Watch Now" button.

import { expect, type Frame, type Locator, type Page } from 'patchright/test';
import type { BILLING_ADDRESS, STRIPE_TEST_CARD } from '../../test-data/paywall';

export class Checkout {
  readonly page: Page;
  readonly timer: Locator;
  readonly options: Locator;
  readonly total: Locator;
  readonly completePurchaseButton: Locator;
  readonly receipt: Locator;
  readonly receiptSummary: Locator;
  readonly receiptWatchNow: Locator;

  constructor(page: Page) {
    this.page = page;
    this.timer = page.getByTestId('paymentCheckoutTimer');
    this.options = page.getByRole('radiogroup');
    this.total = page.getByTestId('checkoutSummaryTotal');
    this.completePurchaseButton = page.getByRole('button', { name: 'Complete Purchase' });
    this.receipt = page.getByTestId('vod-receipt-modal');
    this.receiptSummary = page.getByTestId('vod-receipt-summary-box');
    this.receiptWatchNow = page.getByTestId('vod-receipt-watch-now-button');
  }

  option(label: string): Locator {
    return this.options.getByRole('radio', { name: label, exact: true });
  }

  /** The option's row — label, description and price. */
  optionRow(label: string): Locator {
    return this.option(label).locator('xpath=..');
  }

  async waitForOpen(): Promise<void> {
    await expect(this.timer).toBeVisible({ timeout: 45_000 });
  }

  async expectOption(label: string, price: string): Promise<void> {
    await expect(this.option(label)).toBeVisible();
    await expect(this.optionRow(label)).toContainText(price);
  }

  async choose(label: string): Promise<void> {
    await this.option(label).click();
    await expect(this.option(label)).toBeChecked();
  }

  async fillBillingAddress(a: typeof BILLING_ADDRESS): Promise<void> {
    await this.page.getByPlaceholder('Name as appears on the card').fill(a.name);
    await this.pickFromSelect(this.page.getByRole('combobox', { name: 'Select Country' }), a.country);
    await this.pickFromSelect(this.page.getByPlaceholder('State...'), a.state);
    await this.page.getByPlaceholder('00000').fill(a.zip);
  }

  async fillCard(card: typeof STRIPE_TEST_CARD): Promise<void> {
    const frame = await this.cardFrame();
    await frame.locator('input[name="number"]').fill(card.number);
    await frame.locator('input[name="expiry"]').fill(card.expiry);
    await frame.locator('input[name="cvc"]').fill(card.cvc);
  }

  /** Submit and wait for the receipt. Payment confirm + entitlement grant can take a while on dev. */
  async completePurchase(): Promise<void> {
    await expect(this.completePurchaseButton).toBeEnabled();
    await this.completePurchaseButton.click();
    await expect(this.receipt).toBeVisible({ timeout: 60_000 });
    await expect(this.page.getByTestId('vod-receipt-title')).toHaveText('Thank you for your purchase!');
  }

  /**
   * The Stripe frame holding the card inputs. Stripe mounts several
   * same-titled frames (Link, Google Pay, loader); the right one is the one
   * containing input[name=number], so locate it by content.
   */
  private async cardFrame(): Promise<Frame> {
    let found: Frame | undefined;
    await expect
      .poll(
        async () => {
          for (const f of this.page.frames()) {
            if (!f.url().startsWith('https://js.stripe.com/')) continue;
            if (await f.locator('input[name="number"]').count().catch(() => 0)) {
              found = f;
              return true;
            }
          }
          return false;
        },
        { timeout: 30_000, message: 'Stripe card input frame should mount after billing address' },
      )
      .toBe(true);
    return found!;
  }

  /** Searchable select: focus, type, click the exact option. */
  private async pickFromSelect(input: Locator, value: string): Promise<void> {
    await input.click();
    await this.page.keyboard.type(value);
    await this.page.getByText(value, { exact: true }).last().click();
    await expect(input.locator('xpath=ancestor::*[2]')).toContainText(value);
  }
}
