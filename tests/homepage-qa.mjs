import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const url = 'http://127.0.0.1:8000/';
const directory = 'qa-report';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
const sizes = [320, 375, 390, 430, 768, 1440];
try {
  for (const width of sizes) {
    const mobile = width < 768;
    const compact = width <= 1024;
    const context = await browser.newContext({
      viewport: { width, height: mobile ? 844 : 900 },
      deviceScaleFactor: 1,
      isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    const errors = [];
    // Isolated UI test: third-party map and CDN are optional and have separate production behavior.
    await page.route('**/*', route => route.request().url().startsWith(url) ? route.continue() : route.abort());
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(url) && response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.locator('.demo-float').waitFor();
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => ({ actual: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
      assert.ok(overflow.actual <= overflow.viewport + 2, 'Horizontal overflow: ' + JSON.stringify(overflow));
      await page.screenshot({ path: directory + '/' + width + '-top.png' });

      const toggle = page.locator('[data-collection-toggle]').first();
      if (mobile) {
        await toggle.tap();
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
        await toggle.tap();
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      } else {
        await page.locator('[data-collection]').first().hover();
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
        await page.mouse.move(0, 0);
        await page.waitForFunction(() => document.querySelector('[data-collection-toggle]').getAttribute('aria-expanded') === 'false');
      }

      const favorite = page.locator('[data-ready-card]').first().locator('[data-demo-toggle="favorites"]');
      const cart = page.locator('[data-ready-card]').first().locator('[data-demo-toggle="cart"]');
      await favorite.click();
      assert.equal(await favorite.getAttribute('aria-pressed'), 'true');
      await cart.click();
      assert.equal(await cart.getAttribute('aria-pressed'), 'true');
      await page.locator('#ready-solutions').scrollIntoViewIfNeeded();
      await page.screenshot({ path: directory + '/' + width + '-ready.png' });

      async function openHeaderAction(kind) {
        await page.evaluate(() => window.scrollTo(0, 0));
        if (compact) await page.locator('[data-menu]').click();
        await page.locator('.site-header__actions [data-dialog="' + kind + '"]').click();
        await page.locator('[data-modal][open]').waitFor();
      }
      await openHeaderAction('favorites');
      assert.equal(await page.locator('[data-demo-body] .demo-item').count(), 1);
      await page.locator('[data-demo-body] .demo-item__remove').click();
      await page.locator('[data-demo-body] .demo-empty').waitFor();
      await page.locator('[data-modal] [data-close]').first().click();
      await page.locator('[data-modal][open]').waitFor({ state: 'detached' });
      await openHeaderAction('cart');
      assert.equal(await page.locator('[data-demo-body] .demo-item').count(), 1);
      await page.locator('[data-demo-body] .demo-item__remove').click();
      await page.locator('[data-demo-body] .demo-empty').waitFor();
      await page.locator('[data-modal] [data-close]').first().click();
      await page.locator('[data-modal][open]').waitFor({ state: 'detached' });

      await page.locator('.demo-float').click();
      await page.locator('.demo-chat__question').first().click();
      assert.equal(await page.locator('.demo-chat__message').count(), 3);
      await page.locator('.demo-chat__input').fill('Сколько стоит мебель?');
      await page.locator('.demo-chat__send').click();
      assert.equal(await page.locator('.demo-chat__message').count(), 5);
      await page.screenshot({ path: directory + '/' + width + '-assistant.png' });
      await page.locator('[data-demo-body] a[href="#planner-configurator"]').click();
      await page.waitForFunction(() => location.hash === '#planner-configurator');
      assert.equal(await page.locator('[data-modal]').evaluate(dialog => dialog.open), false);
      await page.locator('[data-planner-type]').selectOption('storage');
      assert.ok(await page.locator('[data-planner-preview]').evaluate(node => node.classList.contains('planner-preview--storage')));
      await page.screenshot({ path: directory + '/' + width + '-planner.png' });

      assert.deepEqual(errors, [], 'Browser errors');
      results.push({ width, result: 'pass', overflow, errors });
      console.log(width + 'px: PASS');
    } catch (error) {
      results.push({ width, result: 'fail', error: error.message, errors });
      console.error(width + 'px: FAIL: ' + error.message);
      await page.screenshot({ path: directory + '/' + width + '-failure.png' }).catch(() => {});
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await writeFile(directory + '/responsive-results.json', JSON.stringify(results, null, 2));
}
if (results.some(result => result.result !== 'pass')) process.exitCode = 1;
