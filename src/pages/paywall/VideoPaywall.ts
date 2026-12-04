// src/pages/paywall/VideoPaywall.ts
//
// Viewer-side paywall on a video page, and the player behind it.
//
// Observed states (2026-12-04):
//   * no entitlement  — `paywall` block, CTA "Get Access", no player.
//   * entitled        — `paywall` block still renders on load, CTA reads
//                       "Watch Now"; clicking it mounts the player
//                       (`video-block-*`, `video-play-pause-button`).
// "Watch Now" is therefore the entitlement signal, and actual playback is
// asserted separately via the <video> element's clock advancing.

import { expect, type Locator, type Page } from 'patchright/test';

export class VideoPaywall {
  readonly page: Page;
  readonly root: Locator;
  readonly getAccessButton: Locator;
  readonly watchNowButton: Locator;
  readonly enterCodeButton: Locator;
  readonly player: Locator;
  readonly playPause: Locator;

  constructor(page: Page) {
    this.page = page;
    this.root = page.getByTestId('paywall');
    const cta = page.getByTestId('paywall-cta-editable-area');
    this.getAccessButton = cta.getByRole('button', { name: 'Get Access' });
    this.watchNowButton = cta.getByRole('button', { name: 'Watch Now' });
    this.enterCodeButton = page.getByRole('button', { name: 'Enter Code' });
    this.player = page.locator('[data-testid^="video-block-"]');
    this.playPause = page.getByTestId('video-play-pause-button');
  }

  /** Gate is up: paywall with "Get Access", and no player mounted. */
  async expectLocked(): Promise<void> {
    await expect(this.root).toBeVisible({ timeout: 30_000 });
    await expect(this.getAccessButton).toBeVisible();
    await expect(this.watchNowButton).toBeHidden();
    await expect(this.player).toHaveCount(0);
  }

  /** The viewer holds an entitlement: the CTA has flipped to "Watch Now". */
  async expectEntitled(): Promise<void> {
    await expect(this.watchNowButton).toBeVisible({ timeout: 30_000 });
    await expect(this.getAccessButton).toBeHidden();
  }

  async getAccess(): Promise<void> {
    await this.getAccessButton.click();
  }

  /** Click "Watch Now" and prove the video is actually playing. */
  async watchAndExpectPlayback(): Promise<void> {
    await this.watchNowButton.click();
    await this.expectPlayback();
  }

  async expectPlayback(): Promise<void> {
    await expect(this.player).toBeVisible({ timeout: 30_000 });
    await expect(this.playPause).toBeVisible();
    await expect(this.root).toBeHidden();
    // Muted autoplay: the clock moving is the proof the stream is served,
    // not just that a player shell rendered.
    await expect
      .poll(
        () => this.page.locator('video').first().evaluate((v: HTMLVideoElement) => v.currentTime),
        { timeout: 30_000, message: 'video currentTime should advance' },
      )
      .toBeGreaterThan(0);
  }
}
