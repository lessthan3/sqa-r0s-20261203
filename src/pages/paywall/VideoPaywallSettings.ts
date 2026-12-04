// src/pages/paywall/VideoPaywallSettings.ts
//
// Admin-side paywall configuration for a single video page.
//
// Path (mapped 2026-12-04 on barbara-paxico):
//   video page (admin) → `paywallPreviewButton` ("Paywall")
//     → `editGate` ("Edit Paywall") → "Paywall Settings" CTA
//     → Video Settings modal, Paywall tab
//
// The Paywall tab holds four independent options, each a
// `label[data-testid=video-settings-paywall-<option>]` wrapping a
// `role=checkbox` button (`aria-checked`). An option's fields render in the
// label's parent element, which is how the two `priceInput-0` fields (one-time
// and rental) are told apart.

import { expect, type Locator, type Page } from 'patchright/test';
import { EntitlementPicker, type NewEntitlement } from './EntitlementPicker';
import type { DurationUnit } from '../../test-data/paywall';

type PaywallOption = 'one-time-purchase' | 'rental' | 'membership' | 'ticket';

export class VideoPaywallSettings {
  readonly page: Page;
  readonly saveButton: Locator;
  readonly picker: EntitlementPicker;

  constructor(page: Page) {
    this.page = page;
    this.saveButton = page.getByTestId('video-settings-modal-save');
    this.picker = new EntitlementPicker(page);
  }

  /** From the video page (admin shell visible), open the Paywall tab. */
  async open(): Promise<void> {
    await this.page.getByTestId('paywallPreviewButton').click();
    await this.page.getByTestId('editGate').click();
    await this.page.getByRole('button', { name: 'Paywall Settings' }).click();
    await expect(this.option('one-time-purchase')).toBeVisible();
  }

  option(name: PaywallOption): Locator {
    return this.page.getByTestId(`video-settings-paywall-${name}`);
  }

  checkbox(name: PaywallOption): Locator {
    return this.option(name).getByRole('checkbox');
  }

  /** The option's own fields (pricing, periods, attached products). */
  section(name: PaywallOption): Locator {
    return this.option(name).locator('xpath=..');
  }

  /** Idempotent — clicks only when the state differs. */
  async setEnabled(name: PaywallOption, enabled: boolean): Promise<void> {
    const box = this.checkbox(name);
    const want = String(enabled);
    if ((await box.getAttribute('aria-checked')) !== want) await box.click();
    await expect(box).toHaveAttribute('aria-checked', want);
  }

  async configureOneTimePurchase(price: number): Promise<void> {
    await this.setEnabled('one-time-purchase', true);
    await this.section('one-time-purchase').getByTestId('priceInput-0').fill(String(price));
  }

  async configureRental(r: {
    price: number;
    startWithin: { value: number; unit: DurationUnit };
    watchFor: { value: number; unit: DurationUnit };
  }): Promise<void> {
    await this.setEnabled('rental', true);
    const s = this.section('rental');
    await s.getByTestId('video-settings-paywall-rental-start-watching-value').fill(String(r.startWithin.value));
    await this.chooseUnit(s.getByTestId('video-settings-paywall-rental-start-watching-unit'), r.startWithin.unit);
    await s.getByTestId('video-settings-paywall-rental-rental-period-value').fill(String(r.watchFor.value));
    await this.chooseUnit(s.getByTestId('video-settings-paywall-rental-rental-period-unit'), r.watchFor.unit);
    await s.getByTestId('priceInput-0').fill(String(r.price));
  }

  async attachNewMembership(spec: NewEntitlement): Promise<void> {
    await this.setEnabled('membership', true);
    await this.section('membership').getByTestId('video-settings-paywall-membership-add').click();
    await this.picker.createAndUse(spec);
    await expect(this.attached('membership')).toContainText(spec.name);
  }

  async attachNewTicket(spec: NewEntitlement): Promise<void> {
    await this.setEnabled('ticket', true);
    await this.section('ticket').getByTestId('video-settings-paywall-ticket-add').click();
    await this.picker.createAndUse(spec);
    await expect(this.attached('ticket')).toContainText(spec.name);
  }

  /** The list of products attached to a membership/ticket option. */
  attached(name: 'membership' | 'ticket'): Locator {
    return this.page.getByTestId(`video-settings-paywall-${name}-${name}s`);
  }

  async save(): Promise<void> {
    await expect(this.saveButton).toBeEnabled();
    await this.saveButton.click();
    await expect(this.saveButton).toBeHidden({ timeout: 30_000 });
  }

  /** Radix select: open the combobox, pick the option by its visible name. */
  private async chooseUnit(combobox: Locator, unit: DurationUnit): Promise<void> {
    if ((await combobox.innerText()).trim() === unit) return;
    await combobox.click();
    await this.page.getByRole('option', { name: unit, exact: true }).click();
    await expect(combobox).toHaveText(unit);
  }
}
