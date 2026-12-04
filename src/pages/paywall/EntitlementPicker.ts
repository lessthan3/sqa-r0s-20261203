// src/pages/paywall/EntitlementPicker.ts
//
// The "Memberships" / "Tickets" catalog modal opened from the video paywall
// settings ("Add Membership" / "Add Ticket"). Lists the site's existing
// products (`entitlement-row-<id>` with Edit + Use) and offers
// "Create Membership" / "Create Ticket", which swaps the modal body to a
// create form (nameInput, descriptionInput, skuInput, pricing, saveButton).
//
// The create form renders while the Video Settings modal is still mounted
// underneath, and both contain `priceInput-0` — see createAndUse.

import { expect, type Locator, type Page } from 'patchright/test';

export interface NewEntitlement {
  name: string;
  description: string;
  sku: string;
  price: number;
  /** Memberships only. */
  billing?: 'Monthly' | 'Annually';
}

export class EntitlementPicker {
  readonly page: Page;
  readonly createButton: Locator;
  readonly search: Locator;

  constructor(page: Page) {
    this.page = page;
    this.createButton = page.getByTestId('entitlement-modal-create');
    this.search = page.getByTestId('entitlement-modal-search');
  }

  /** Row for an existing catalog product, by display name. */
  row(name: string): Locator {
    return this.page.locator('[data-testid^="entitlement-row-"]:not([data-testid*="-edit-"]):not([data-testid*="-use-"])').filter({ hasText: name });
  }

  async waitForOpen(): Promise<void> {
    await expect(this.createButton).toBeVisible();
  }

  /** Create a product in the catalog and attach it to the video. */
  async createAndUse(spec: NewEntitlement): Promise<void> {
    await this.waitForOpen();
    await this.createButton.click();
    await expect(this.page.getByTestId('nameInput')).toBeVisible();

    await this.page.getByTestId('nameInput').fill(spec.name);
    await this.page.getByTestId('descriptionInput').fill(spec.description);
    await this.page.getByTestId('skuInput').fill(spec.sku);
    if (spec.billing) {
      await this.page
        .getByTestId(spec.billing === 'Monthly' ? 'monthOption' : 'yearOption')
        .click();
    }
    // Three priceInput-0 render at once (one-time, rental, this form); the
    // create form's is last in the DOM (probed 2026-12-04).
    await this.page.getByTestId('priceInput-0').last().fill(String(spec.price));
    await this.page.getByTestId('saveButton').click();

    await this.useIfListed(spec.name);
  }

  /**
   * After Save the modal either attaches the new product and closes, or
   * returns to the catalog list. In the list case, attach it with "Use".
   * The catalog list stays rendered (and "visible") BEHIND the create form,
   * so the form's own Back button is the open/closed signal.
   */
  private async useIfListed(name: string): Promise<void> {
    const row = this.row(name);
    await expect(this.page.getByTestId('backButton')).toBeHidden({ timeout: 30_000 });
    if (await this.createButton.isVisible()) {
      await this.search.fill(name);
      await expect(row).toHaveCount(1);
      await row.getByRole('button', { name: 'Use' }).click();
    }
    await expect(this.createButton).toBeHidden();
  }
}
