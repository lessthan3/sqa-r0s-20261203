// Shared dump helper for the exploratory _probe-* specs.
import type { Page } from 'patchright/test';
import { writeFileSync, mkdirSync } from 'node:fs';

export const OUT = 'reports/probe';
mkdirSync(OUT, { recursive: true });

export async function dump(page: Page, step: string): Promise<void> {
  const info = await page.evaluate(() => {
    const vis = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const ids = [...document.querySelectorAll('[data-testid]')]
      .filter(vis)
      .map((e) => {
        const t = (e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 70);
        return `${e.getAttribute('data-testid')} <${e.tagName.toLowerCase()}> ${t}`;
      });
    const buttons = [...document.querySelectorAll('button,[role=button],a,input,select,[role=radio],iframe')]
      .filter(vis)
      .map((e) => {
        const el = e as HTMLInputElement;
        const t = (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 50);
        return `${el.tagName.toLowerCase()} name=${el.getAttribute('name') ?? ''} type=${el.getAttribute('type') ?? ''} aria=${el.getAttribute('aria-label') ?? ''} ph=${el.getAttribute('placeholder') ?? ''} src=${(el.getAttribute('src') ?? '').slice(0, 60)} :: ${t}`;
      });
    return { url: location.href, ids, buttons };
  });
  writeFileSync(`${OUT}/${step}.json`, JSON.stringify(info, null, 2));
  await page.screenshot({ path: `${OUT}/${step}.png` });
}
