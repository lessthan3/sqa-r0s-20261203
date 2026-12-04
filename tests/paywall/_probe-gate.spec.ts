// Exploratory probe — maps the admin gate/paywall editor UI. Read-only:
// never clicks Publish/Save. Run: RUN_PROBES=1 npx patchright test tests/paywall/_probe-gate.spec.ts --no-deps
import { test } from '../../src/fixtures';
import type { Page } from 'patchright/test';
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = 'reports/probe';
mkdirSync(OUT, { recursive: true });

async function dump(page: Page, step: string): Promise<void> {
  const info = await page.evaluate(() => {
    const vis = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const ids = [...document.querySelectorAll('[data-testid]')]
      .filter(vis)
      .map((e) => {
        const t = (e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
        return `${e.getAttribute('data-testid')} <${e.tagName.toLowerCase()}> ${t}`;
      });
    const buttons = [...document.querySelectorAll('button,[role=button],a,input,select,[role=tab],[role=option]')]
      .filter(vis)
      .map((e) => {
        const el = e as HTMLInputElement;
        const t = (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 50);
        return `${el.tagName.toLowerCase()} name=${el.getAttribute('name') ?? ''} type=${el.getAttribute('type') ?? ''} aria=${el.getAttribute('aria-label') ?? ''} ph=${el.getAttribute('placeholder') ?? ''} :: ${t}`;
      });
    return { url: location.href, ids, buttons };
  });
  writeFileSync(`${OUT}/${step}.json`, JSON.stringify(info, null, 2));
  await page.screenshot({ path: `${OUT}/${step}.png` });
}

test('probe admin gate editor', async ({ adminPage: page }) => {
  test.setTimeout(240_000);
  await dump(page, '01-landing');
  await page.getByTestId('paywallPreviewButton').click();
  await page.waitForTimeout(3000);
  await dump(page, '02-paywall-preview');
  await page.getByTestId('editGate').click();
  await page.waitForTimeout(3000);
  await dump(page, '03-gate-editor');
  await page.getByRole('button', { name: 'Paywall Settings' }).click();
  await page.waitForTimeout(3000);
  await dump(page, '04-paywall-settings');
  await page.getByTestId('video-settings-paywall-membership').click();
  await page.waitForTimeout(2000);
  await dump(page, '05-membership-checked');
  await page.getByTestId('video-settings-paywall-ticket').click();
  await page.waitForTimeout(2000);
  await page.getByTestId('video-settings-paywall-ticket').scrollIntoViewIfNeeded();
  await dump(page, '06-ticket-checked');
  await page.getByTestId('video-settings-paywall-membership-add').click();
  await page.waitForTimeout(3000);
  await dump(page, '07-add-membership');
  await page.getByTestId('entitlement-modal-create').click();
  await page.waitForTimeout(3000);
  await dump(page, '08-create-membership');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1500);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1500);
  await dump(page, '08b-after-escape');
  await page.getByTestId('video-settings-paywall-ticket-add').click();
  await page.waitForTimeout(3000);
  await dump(page, '09-add-ticket');
  await page.getByTestId('entitlement-modal-create').click();
  await page.waitForTimeout(3000);
  await dump(page, '10-create-ticket');
});
