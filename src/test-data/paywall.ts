// src/test-data/paywall.ts
//
// The entitlement catalog the paywall suite sets up, and the hand-off between
// the admin setup (tests/paywall/paywall.setup.ts) and the viewer specs.
//
// Membership and ticket products are created fresh each run with a run-unique
// name + SKU, so a run never depends on catalog rows another person (or an
// earlier run) may have edited. One-time purchase and rental are per-video
// settings, not catalog products — the checkout labels them "Buy" / "Rent".

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { faker } from '@faker-js/faker';

export type DurationUnit = 'Hours' | 'Days' | 'Weeks' | 'Months';

export interface PaywallCatalog {
  runId: string;
  oneTimePurchase: { checkoutLabel: string; price: number };
  rental: {
    checkoutLabel: string;
    price: number;
    startWithin: { value: number; unit: DurationUnit };
    watchFor: { value: number; unit: DurationUnit };
  };
  membership: {
    name: string;
    sku: string;
    description: string;
    billing: 'Monthly' | 'Annually';
    price: number;
  };
  ticket: { name: string; sku: string; description: string; price: number };
}

/** Distinct prices per type so a checkout total proves WHICH product was charged. */
export function buildPaywallCatalog(runId = Date.now().toString(36)): PaywallCatalog {
  return {
    runId,
    oneTimePurchase: { checkoutLabel: 'Buy', price: 5 },
    rental: {
      checkoutLabel: 'Rent',
      price: 3,
      startWithin: { value: 7, unit: 'Days' },
      watchFor: { value: 2, unit: 'Days' },
    },
    membership: {
      name: `QA E2E Membership ${runId}`,
      sku: `qa-e2e-membership-${runId}`,
      description: 'Created by the paywall e2e suite.',
      billing: 'Monthly',
      price: 4,
    },
    ticket: {
      name: `QA E2E Ticket ${runId}`,
      sku: `qa-e2e-ticket-${runId}`,
      description: 'Created by the paywall e2e suite.',
      price: 6,
    },
  };
}

/** Checkout/receipt price format, e.g. `EUR €5.00`. The site's catalog currency is EUR. */
export function formatPrice(amount: number): string {
  return `EUR €${amount.toFixed(2)}`;
}

/** Setup → spec hand-off. Lives beside the auth dumps; regenerated every run. */
const CATALOG_PATH = resolve('.auth/paywall-catalog.json');

export function writeCatalog(catalog: PaywallCatalog): void {
  mkdirSync(dirname(CATALOG_PATH), { recursive: true });
  writeFileSync(CATALOG_PATH, JSON.stringify(catalog, null, 2));
}

export function readCatalog(): PaywallCatalog {
  try {
    return JSON.parse(readFileSync(CATALOG_PATH, 'utf8')) as PaywallCatalog;
  } catch {
    throw new Error(
      `[paywall] ${CATALOG_PATH} is missing. It is written by ` +
        `tests/paywall/paywall.setup.ts — run the paywall project ` +
        `(npm run test:paywall) so setup runs first.`,
    );
  }
}

/** A brand-new viewer identity. Unique per call; the account is created in the UI. */
export interface ViewerCredentials {
  email: string;
  password: string;
  username: string;
}

export function newViewerCredentials(): ViewerCredentials {
  const tag = `${Date.now().toString(36)}${faker.string.alphanumeric(4).toLowerCase()}`;
  return {
    email: `qa+paywall-${tag}@example.com`,
    password: `Qa-${faker.string.alphanumeric(10)}-9!`,
    username: `qapw${tag}`.slice(0, 20),
  };
}

/** Stripe test-mode card. The site's Stripe key is pk_test_… on dev. */
export const STRIPE_TEST_CARD = {
  number: '4242424242424242',
  expiry: '12 / 34',
  cvc: '123',
} as const;

export const BILLING_ADDRESS = {
  name: 'QA Paywall',
  country: 'United States',
  state: 'California',
  zip: '94107',
} as const;
