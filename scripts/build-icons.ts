/**
 * Renders the PWA icons from logo A (Kreuznadel) with the preinstalled Chromium.
 * Run: npx tsx scripts/build-icons.ts
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { ROOT } from './lib/store';

// Uses the Chromium that is installed on this machine (PLAYWRIGHT_PATH overrides the lookup).
const req = createRequire(import.meta.url);
const { chromium } = req(process.env.PLAYWRIGHT_PATH ?? (() => { try { return req.resolve('playwright'); } catch { return 'playwright'; } })()) as typeof import('playwright');

const PIN = '<path d="M32 3C17.6 3 8 13.4 8 26.6 8 42.8 32 61 32 61s24-18.2 24-34.4C56 13.4 46.4 3 32 3Z" fill="#fff"/><path d="M28 14.5h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#DA291C"/>';
// "any": red rounded square, white pin. "maskable": full-bleed red, pin inside the 80% safe zone.
const svg = (maskable: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">` +
  (maskable ? '<rect width="100" height="100" fill="#DA291C"/>' : '<rect width="100" height="100" rx="22" fill="#DA291C"/>') +
  `<g transform="translate(${maskable ? '21.2 21.2) scale(0.9' : '20 17) scale(0.94'})">${PIN}</g></svg>`;

const out = join(ROOT, 'public/icons');
writeFileSync(join(out, 'icon.svg'), svg(false));
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, size, maskable, bg] of [
  ['icon-192.png', 192, false, 'transparent'],
  ['icon-512.png', 512, false, 'transparent'],
  ['maskable-512.png', 512, true, 'transparent'],
  ['apple-touch-icon.png', 180, true, '#DA291C'],
] as const) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:${bg}">${svg(maskable)}</body></html>`);
  await page.screenshot({ path: join(out, file), omitBackground: bg === 'transparent' });
  console.log('wrote', file);
}
await browser.close();
