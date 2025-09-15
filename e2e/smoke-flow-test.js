const { test, expect } = require('@playwright/test');

test.describe('E2E Smoke', () => {
  test('homepage renders', async ({ page }) => {
    const res = await page.goto('/', { waitUntil: 'domcontentloaded' });
    expect(res && res.ok()).toBeTruthy();
    await expect(page.locator('body')).toBeVisible();
  });

  test('/multiplayer loads', async ({ page }) => {
    const res = await page.goto('/multiplayer', { waitUntil: 'domcontentloaded' });
    expect(res && res.ok()).toBeTruthy();
    await expect(page.locator('body')).toBeVisible();
  });

  test('/multiplayer/lobby loads', async ({ page }) => {
    const res = await page.goto('/multiplayer/lobby', { waitUntil: 'domcontentloaded' });
    // In dev, Next may return a 200 with dynamic content; assert non-empty content
    expect(res && res.status() < 500).toBeTruthy();
    await expect(page.locator('body')).toBeVisible();
  });
});

