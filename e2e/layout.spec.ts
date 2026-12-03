import { test, expect } from './fixtures';

const WIDTHS = [360, 390, 768, 1280, 1440, 1920, 2560];
const PAGES = ['/', '/en'].flatMap((path) => WIDTHS.map((width) => [path, width] as const));

for (const colorScheme of ['dark', 'light'] as const) {
  for (const [path, width] of PAGES) {
    test(`sem rolagem horizontal em ${path} a ${width}px (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const overflowAt = () =>
        page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(await overflowAt(), 'no topo').toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(300);
      expect(await overflowAt(), 'no fim da página').toBeLessThanOrEqual(0);
    });
  }
}
