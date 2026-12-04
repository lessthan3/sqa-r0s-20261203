// src/utils/urls.ts
//
// URL builders for pages under test. Specs never hard-code a page URL — they
// ask here, so retargeting a run is a profile change, not a spec edit.

import { env } from './env';
import { testData } from '../test-data';

/**
 * Site root (`https://<host>/<siteSlug>`), derived from BASE_URL so an
 * ad-hoc BASE_URL override (branch deploy, proxy) is honoured. BASE_URL may
 * itself point at a deeper page on the site — anything after the slug is
 * dropped.
 */
export function siteRootUrl(): string {
  const url = new URL(env.BASE_URL);
  const marker = `/${testData.siteSlug}`;
  const idx = url.pathname.indexOf(marker);
  if (idx === -1) {
    throw new Error(
      `[urls] BASE_URL '${env.BASE_URL}' does not contain the profile's site ` +
        `slug '${testData.siteSlug}'. Add a profile in ` +
        `src/test-data/environments.ts and select it with TEST_ENV.`,
    );
  }
  return `${url.origin}${url.pathname.slice(0, idx + marker.length)}`;
}

/** The paywalled video page the paywall suite configures and buys from. */
export function paywallVideoUrl(): string {
  return `${siteRootUrl()}/v/${testData.paywallVideo.id}`;
}
