// Exploratory probe — dumps the Paywall tab DOM (classes stripped). Read-only.
import { test } from '../../src/fixtures';
import { writeFileSync } from 'node:fs';
import { OUT } from './_probe-dump';

test('probe paywall tab html', async ({ adminPage: page }) => {
  await page.getByTestId('paywallPreviewButton').click();
  await page.getByTestId('editGate').click();
  await page.getByRole('button', { name: 'Paywall Settings' }).click();
  await page.getByTestId('video-settings-modal-save').waitFor();
  const html = await page.getByTestId('video-settings-paywall-one-time-purchase').evaluate((el) => {
    let root: Element = el;
    while (root.parentElement && !root.parentElement.querySelector('[data-testid="video-settings-modal-save"]')) root = root.parentElement;
    root = root.parentElement ?? root;
    const clone = root.cloneNode(true) as Element;
    clone.querySelectorAll('*').forEach((n) => { n.removeAttribute('class'); n.removeAttribute('style'); if (n.tagName === 'svg') n.innerHTML = ''; if (n.tagName === 'path') n.remove(); });
    return clone.outerHTML;
  });
  writeFileSync(`${OUT}/tab.html`, html);
});
