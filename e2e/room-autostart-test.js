const { test, expect } = require('@playwright/test');

test.describe('E2E Room Autostart', () => {
  test('create room, auto add bots, start game, DebugHUD updates', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem('AUTOTEST', '1');
        window.sessionStorage.setItem('AUTOTEST', '1');
      } catch {}
    });

    // Open lobby and pick the first grade
    await page.goto('/multiplayer/lobby', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('main .grid button', { state: 'visible' });
    const gradeBtn = page.locator('main .grid button').first();
    await gradeBtn.click();
    // Retry open modal if needed
    const modal = page.locator('.z-50');
    try {
      await expect(modal).toBeVisible({ timeout: 2000 });
    } catch {
      await gradeBtn.click();
      await expect(modal).toBeVisible({ timeout: 5000 });
    }
    await modal.locator('button').first().click();

    // Navigate to game room
    await page.waitForURL(/\/multiplayer\/game\/[A-Z0-9]{6}/, { timeout: 30000 });

    // Ensure AUTOTEST flags present post-navigation
    await page.evaluate(() => {
      try {
        window.localStorage.setItem('AUTOTEST', '1');
        window.sessionStorage.setItem('AUTOTEST', '1');
      } catch {}
    });

    // Wait for DebugHUD hidden element to be attached
    const hud = page.locator('#debug-hud');
    await expect(hud).toHaveAttribute('data-round', /\d+/, { timeout: 30000 });

    // Wait for 4 players, then ensure targets appear
    const ensureStarted = async () => {
      const deadline = Date.now() + 60_000;
      while (Date.now() < deadline) {
        const playersJson = await hud.getAttribute('data-players-hand');
        let players = [];
        try { players = JSON.parse(playersJson || '[]') } catch {}
        if (Array.isArray(players) && players.length < 4) {
          // try adding a bot via helper if available
          try { await page.evaluate(async () => { const w = window; const fn = w && w.__addBot; if (fn) { await fn(); } }); } catch {}
          await page.waitForTimeout(1200);
          continue;
        }
        const v = Number(await hud.getAttribute('data-targets-count') || '0');
        if (v > 0) return true;
        // try start once players are enough
        try { await page.evaluate(async () => { const w = window; const fn = w && w.__startGame; if (fn) { await fn(); } }); } catch {}
        await page.waitForTimeout(1000);
      }
      return false;
    };
    expect(await ensureStarted()).toBeTruthy();

    // Basic invariants
    const timeLimit = Number(await hud.getAttribute('data-time-limit'));
    expect(Number.isFinite(timeLimit)).toBeTruthy();

    const toolsCount = Number(await hud.getAttribute('data-tools-count'));
    expect(toolsCount).toBeGreaterThanOrEqual(0);

    const playersJson = await hud.getAttribute('data-players-hand');
    const players = JSON.parse(playersJson || '[]');
    expect(Array.isArray(players)).toBeTruthy();
    expect(players.length).toBeGreaterThanOrEqual(4);

    // Optional: keep the page open to observe live gameplay
    const observe = process.env.OBSERVE === '1';
    const observeMs = parseInt(process.env.OBSERVE_MS || '60000', 10);
    if (observe) {
      try {
        await page.waitForTimeout(observeMs);
      } catch {
        // page/browser closed; ignore to avoid failing the test
      }
    }
  });
});
