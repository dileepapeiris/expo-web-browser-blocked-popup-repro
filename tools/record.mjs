// usage: node record.mjs <url> <out-dir> <name>
// Records a headless Chromium session with the popup blocker ON (Playwright disables it by default).
import { chromium } from 'playwright';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [url, outDir, name] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const blockAll = process.env.BLOCK_ALL === '1';
const browser = await chromium.launch({
  ignoreDefaultArgs: ['--disable-popup-blocking'],
  args: blockAll ? ['--block-new-web-contents'] : [],
});
const context = await browser.newContext({
  viewport: { width: 900, height: 640 },
  recordVideo: { dir: outDir, size: { width: 900, height: 640 } },
});
const page = await context.newPage();
const events = [];
const note = (text) => events.push(`${new Date().toISOString()} ${text}`);
context.on('page', (popup) => { note(`popup opened: ${popup.url()}`); popup.close().catch(() => {}); });
await page.goto(url, { timeout: 180000 });
await page.getByTestId('open-now').waitFor({ timeout: 180000 });
await page.waitForTimeout(1500);
note('click 1. open now');
await page.getByTestId('open-now').click();
await page.waitForTimeout(2000);
note('click 2. open after 2 s');
await page.getByTestId('open-later').click();
await page.waitForTimeout(4000);
note('click 3. in-app browser');
await page.getByTestId('open-iab').click();
await page.waitForTimeout(2500);
const log = await page.getByTestId('log').innerText();
await page.screenshot({ path: join(outDir, `${name}.png`) });
const video = page.video();
await context.close();
await browser.close();
renameSync(await video.path(), join(outDir, `${name}.webm`));
writeFileSync(join(outDir, `${name}-log.txt`), events.join('\n') + '\n\n--- app log ---\n' + log + '\n');
console.log(log);
