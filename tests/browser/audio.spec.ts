import { expect, test } from '@playwright/test';

test('entering the dungeon is silent and footsteps stop after playing', async ({ page }) => {
  await page.addInitScript(() => {
    const counts = { started: 0, ended: 0 };
    Object.assign(window, { audioCounts: counts });
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      counts.started++;
      this.addEventListener('ended', () => counts.ended++, { once: true });
      start.call(this, when);
    };
  });

  const counts = () => page.evaluate(() => (window as any).audioCounts);
  await page.goto('/');
  await page.locator('[data-command="start"]').first().click();
  await page.locator('[data-command="begin"]').first().click();
  expect(await counts()).toEqual({ started: 0, ended: 0 });
  await page.keyboard.press('w');
  await expect.poll(counts).toEqual({ started: 1, ended: 1 });
});
