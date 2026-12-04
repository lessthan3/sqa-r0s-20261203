// src/fixtures/paywall.ts
//
// Paywall-suite fixtures, appended to the chain (paywall → incognito → auth
// → base).
//
//   paywallCatalog     — the products tests/paywall/paywall.setup.ts created
//                        this run (names, prices, checkout labels).
//   newPaywallViewer() — a brand-new ANONYMOUS viewer on the paywalled video,
//                        in its own browser, with fresh credentials ready
//                        for sign-up. Never reuses an account: an account
//                        that already bought something can't prove a
//                        purchase grants access.
//   signInAsViewer(c)  — a SECOND browser (no shared cookies/storage) that
//                        logs in as an existing viewer and opens the video —
//                        the "fresh login" persistence check.
//
// Both spawn contexts through openAnonymousPage, so lifecycle/teardown is
// owned by the incognito fixture.

import { test as base } from './incognito';
import type { Page } from 'patchright/test';
import { seedRejectedConsent } from '../pages/CookieBanner';
import { testData } from '../test-data';
import {
  newViewerCredentials,
  readCatalog,
  type PaywallCatalog,
  type ViewerCredentials,
} from '../test-data/paywall';
import { paywallVideoUrl } from '../utils/urls';
import { PaywallViewer } from '../utils/paywallViewer';
import { UserProfileDropdown } from '../pages/UserProfileDropdown';

type PaywallFixtures = {
  paywallCatalog: PaywallCatalog;
  newPaywallViewer: () => Promise<PaywallViewer>;
  signInAsViewer: (credentials: ViewerCredentials) => Promise<PaywallViewer>;
};

/**
 * Spawned contexts don't get the worker context's consent seed, and the
 * banner renders too late for openAnonymousPage's 2s dismiss window. A late
 * banner click also dismisses the checkout panel (outside-click), so seed
 * consent and load the video fresh instead of dismissing reactively.
 */
async function openVideoAnonymously(page: Page): Promise<void> {
  await seedRejectedConsent(page.context(), testData.siteId);
  await page.goto(paywallVideoUrl());
}

export const test = base.extend<PaywallFixtures>({
  paywallCatalog: async ({}, use) => {
    await use(readCatalog());
  },

  newPaywallViewer: async ({ openAnonymousPage }, use) => {
    await use(async () => {
      const page = await openAnonymousPage();
      await openVideoAnonymously(page);
      return new PaywallViewer(page, newViewerCredentials());
    });
  },

  signInAsViewer: async ({ openAnonymousPage }, use) => {
    await use(async (credentials) => {
      const page = await openAnonymousPage();
      await openVideoAnonymously(page);
      const viewer = new PaywallViewer(page, credentials);
      await viewer.auth.login(credentials.email, credentials.password);
      await new UserProfileDropdown(page).waitForTriggerVisible();
      return viewer;
    });
  },
});

export { expect } from './incognito';
