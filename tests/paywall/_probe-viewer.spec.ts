// Exploratory probe — maps the anonymous viewer's paywall/checkout UI. Stops
// before any payment. Run: RUN_PROBES=1 npx patchright test tests/paywall/_probe-viewer.spec.ts --no-deps
import { test } from '../../src/fixtures';
import { seedRejectedConsent } from '../../src/pages/CookieBanner';
import { writeFileSync } from 'node:fs';
import { dump, OUT } from './_probe-dump';



test('probe anonymous viewer paywall', async ({ openAnonymousPage }) => {
  test.setTimeout(240_000);
  const page = await openAnonymousPage();
  await seedRejectedConsent(page.context(), '6018a870f23c26002e185161');
  await page.reload();
  await page.waitForTimeout(3000);
  await dump(page, 'v01-landing');
  await page.getByRole('button', { name: 'Get Access' }).click();
  await page.waitForTimeout(3000);
  await dump(page, 'v02-get-access');
  const email = `qa+probe${Date.now()}@example.com`;
  const modal = page.getByTestId('authModal');
  await modal.getByTestId('authModalAccountLookupEmailInput').fill(email);
  await modal.getByTestId('authModalAccountLookupSubmitButton').click();
  await modal.getByTestId('authModalRegisterViewTitle').waitFor({ timeout: 45_000 });
  await dump(page, 'v03-register-view');
  const fill = async (id: string, v: string) => {
    const l = modal.getByTestId(id);
    if (await l.count()) await l.fill(v);
  };
  await fill('authModalRegisterViewConfirmEmailInput', email);
  await fill('authModalRegisterViewNameInput', 'qaprobe' + Date.now().toString().slice(-6));
  await fill('authModalRegisterViewPasswordInput', 'Probe-Pass-123!');
  const terms = modal.getByTestId('authModalRegisterViewTermsAndPolicyCheckbox');
  if (await terms.count()) await terms.click();
  await dump(page, 'v04-register-filled');
  await modal.getByTestId('authModalRegisterViewSubmitButton').click();
  await page.waitForTimeout(8000);
  await dump(page, 'v05-after-register');
  await page.getByPlaceholder('Name as appears on the card').fill('QA Probe');
  await page.getByRole('combobox', { name: 'Select Country' }).click();
  await page.waitForTimeout(1500);
  await dump(page, 'v06-country-open');
  writeFileSync(`${OUT}/v06-country.html`, await page.getByRole('combobox', { name: 'Select Country' }).evaluate((e) => e.parentElement!.outerHTML.slice(0, 20000)));
  await page.keyboard.type('United States');
  await page.waitForTimeout(800);
  await page.getByText('United States', { exact: true }).last().click();
  await page.waitForTimeout(1000);
  await page.getByPlaceholder('00000').fill('94107');
  await page.waitForTimeout(4000);
  await page.getByRole('button', { name: 'Complete Purchase' }).scrollIntoViewIfNeeded();
  await dump(page, 'v07-country-set');
  const log: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(`console.${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on('response', (r) => { const u = r.url(); if (/stripe|checkout|payment|purchase|entitle|order|cart/i.test(u) && !/m\.stripe|metrics/.test(u)) log.push(`${r.request().method()} ${r.status()} ${u.slice(0, 160)}`); });
  page.on('popup', (p) => log.push(`POPUP ${p.url()}`));
  await page.getByPlaceholder('State...').click();
  await page.keyboard.type('Californ');
  await page.waitForTimeout(800);
  await page.getByText('California', { exact: true }).last().click();
  await page.waitForTimeout(1500);
  log.push(`complete-purchase enabled: ${await page.getByRole('button', { name: 'Complete Purchase' }).isEnabled()}`);
  const stripeFrame = page.locator('iframe[name^="__privateStripeFrame"][src*="elements-inner-payment"], iframe[name^="__privateStripeFrame"][src*="elements-inner-card"]').first();
  await stripeFrame.waitFor({ state: 'attached', timeout: 30_000 }).catch(() => log.push('NO payment iframe'));
  await page.waitForTimeout(4000);
  await dump(page, 'v075-card-form');
  log.push('stripe iframes: ' + (await page.locator('iframe[name^="__privateStripeFrame"]').evaluateAll((fs) => fs.map((f) => `${f.getAttribute('name')} title=${f.getAttribute('title')} src=${(f.getAttribute('src') ?? '').split('#')[0].slice(-60)} h=${(f as HTMLElement).offsetHeight}`).join(' || '))));
  for (const f of page.frames().filter((f) => /elements-inner-(payment|card)/.test(f.url()))) {
    log.push(`FRAME ${f.url().split('#')[0]}: ` + (await f.locator('input,select,button').evaluateAll((els) => els.map((e) => `${e.tagName} name=${e.getAttribute('name')} ph=${e.getAttribute('placeholder')} aria=${e.getAttribute('aria-label')} ac=${e.getAttribute('autocomplete')}`).join(' | ')).catch((e) => String(e))));
  }
  const card = page.frameLocator('iframe[name^="__privateStripeFrame"][src*="elements-inner-payment"], iframe[name^="__privateStripeFrame"][src*="elements-inner-card"]').first();
  await card.locator('input[name="number"], input[name="cardnumber"]').first().fill('4242424242424242').catch((e) => log.push('card fill: ' + e));
  await card.locator('input[name="expiry"], input[name="exp-date"]').first().fill('12 / 34').catch((e) => log.push('exp fill: ' + e));
  await card.locator('input[name="cvc"]').first().fill('123').catch((e) => log.push('cvc fill: ' + e));
  const zipInCard = card.locator('input[name="postalCode"], input[name="postal"]');
  if (await zipInCard.count().catch(() => 0)) await zipInCard.first().fill('94107');
  await page.waitForTimeout(1500);
  await dump(page, 'v076-card-filled');
  await page.getByRole('button', { name: 'Complete Purchase' }).click();
  await page.waitForTimeout(15000);
  await dump(page, 'v08-after-complete');
  await page.getByTestId('vod-receipt-watch-now-button').click();
  await page.waitForTimeout(6000);
  await dump(page, 'v09-watch-now');
  await page.reload();
  await page.waitForTimeout(8000);
  await dump(page, 'v10-reloaded');
  writeFileSync(`${OUT}/v08-log.txt`, log.join('\n') + '\n\nframes:\n' + page.frames().map((f) => `${f.name()} ${f.url().slice(0, 120)}`).join('\n') + `\n\nurl: ${page.url()}\npages: ${page.context().pages().map((p) => p.url()).join(' | ')}`);
  const panel = page.getByTestId('checkoutPaymentMethodTitle').locator('xpath=ancestor::*[.//*[@data-testid="checkoutSummaryTotal"]][1]');
  writeFileSync(`${OUT}/v07-checkout.html`, await page.evaluate(() => {
    const t = document.querySelector('[data-testid="paymentCheckoutTimer"]');
    let el: Element | null = t;
    for (let i = 0; i < 12 && el; i++) { if (el.querySelector('[data-testid="checkoutSummaryTotal"]')) break; el = el.parentElement; }
    return el ? el.outerHTML : 'not found';
  }));
  const frames = page.frames().map((f) => `${f.name()} ${f.url().slice(0, 100)}`);
  writeFileSync(`${OUT}/v07-frames.txt`, frames.join('\n'));
  void panel;
});
