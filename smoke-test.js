const { test, expect } = require('@playwright/test');

test.describe('Remote Smoke', () => {
  test('homepage renders', async ({ page }) => {
    // Use remote site; ignore HTTPS errors is enabled in config
    await page.goto('https://card.ke79.com', { waitUntil: 'domcontentloaded' });
    // Basic sanity: page has a title or root content
    const title = await page.title();
    await page.screenshot({ path: 'playwright-report/smoke-homepage.png', fullPage: true });
    expect(title).not.toBe('');
  });
});

