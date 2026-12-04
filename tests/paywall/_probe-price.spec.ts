// Exploratory probe — how the create-membership price input takes input. No save.
import { test } from '../../src/fixtures';
import { paywallVideoUrl } from '../../src/utils/urls';
import { VideoPaywallSettings } from '../../src/pages/paywall/VideoPaywallSettings';
import { writeFileSync } from 'node:fs';
import { OUT } from './_probe-dump';

test('probe price input', async ({ adminPage: page }) => {
  await page.goto(paywallVideoUrl());
  const s = new VideoPaywallSettings(page);
  await s.open();
  await s.setEnabled('membership', true);
  await s.section('membership').getByTestId('video-settings-paywall-membership-add').click();
  await page.getByTestId('entitlement-modal-create').click();
  const log: string[] = [];
  const prices = page.getByTestId('priceInput-0');
  log.push(`priceInput-0 count=${await prices.count()}`);
  for (let i = 0; i < await prices.count(); i++) log.push(`  [${i}] value=${await prices.nth(i).inputValue()} visible=${await prices.nth(i).isVisible()}`);
  const form = page.locator('div').filter({ has: page.getByTestId('nameInput') }).filter({ has: page.getByTestId('saveButton') }).last();
  log.push(`form priceInput count=${await form.getByTestId('priceInput-0').count()}`);
  const p = form.getByTestId('priceInput-0');
  await p.fill('4');
  log.push(`after fill('4'): ${await p.inputValue()}`);
  await p.fill('');
  await p.pressSequentially('4');
  log.push(`after pressSequentially('4'): ${await p.inputValue()}`);
  await p.blur();
  log.push(`after blur: ${await p.inputValue()}`);
  log.push(`saveButtons=${await page.getByTestId('saveButton').count()} formSave enabled=${await form.getByTestId('saveButton').isEnabled()}`);
  log.push(`createButton visible (behind form)=${await page.getByTestId('entitlement-modal-create').isVisible()}`);
  log.push(`backButton visible=${await page.getByTestId('backButton').isVisible()}`);
  writeFileSync(`${OUT}/price.txt`, log.join('\n'));
});
