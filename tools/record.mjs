// usage: node record-real.mjs <url> <out-dir> <name>
// Drives the installed Google Chrome (headed, Chrome's own popup blocker) and records the window region with screencapture.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [url, outDir, name] = process.argv.slice(2);
const X = 120, Y = 80, W = 1000, H = 760;
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  ignoreDefaultArgs: ['--disable-popup-blocking'],
  args: [`--window-position=${X},${Y}`, `--window-size=${W},${H}`],
});
const context = await browser.newContext({ viewport: null });
const page = await context.newPage();
const events = [];
const note = (text) => events.push(`${new Date().toISOString()} ${text}`);
context.on('page', (popup) => { note(`popup opened: ${popup.url()}`); setTimeout(() => popup.close().catch(() => {}), 1500); });
await page.goto(url, { timeout: 180000 });
await page.getByTestId('open-now').waitFor({ timeout: 180000 });
await page.waitForTimeout(1000);
const rec = spawn('screencapture', ['-x', '-V', '22', '-R', `${X},${Y},${W},${H}`, join(outDir, `${name}.mov`)]);
await page.waitForTimeout(1500);
note('click 1. open now');
await page.getByTestId('open-now').click();
await page.waitForTimeout(3000);
note('click 2. open after 6 s');
await page.getByTestId('open-later').click();
await page.waitForTimeout(8500);
note('click 3. in-app browser');
await page.getByTestId('open-iab').click();
await page.waitForTimeout(2500);
const log = await page.getByTestId('log').innerText();
await page.screenshot({ path: join(outDir, `${name}.png`) });
await new Promise((r) => rec.on('exit', r));
await browser.close();
writeFileSync(join(outDir, `${name}-log.txt`), events.join('\n') + '\n\n--- app log ---\n' + log + '\n');
console.log(log);
