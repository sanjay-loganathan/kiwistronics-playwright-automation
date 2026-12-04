import { test, expect } from '@playwright/test';

// Demo spec file to show how real bugs & errors appear in the Playwright HTML report
test.describe.configure({ mode: 'default' });

test('Demo 1 (Pass): Valid homepage loads cleanly', async ({ page }) => {
  const res = await page.goto('https://the-internet.herokuapp.com/', { waitUntil: 'domcontentloaded' });
  expect(res?.status()).toBe(200);
});

test('Demo 2 (Bug - Broken Images): Detects images that fail to load', async ({ page }) => {
  await page.goto('https://the-internet.herokuapp.com/broken_images', { waitUntil: 'load' });

  const brokenImages = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img'))
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.src)
  );

  // This will FAIL and list the broken image URLs in the report
  expect(brokenImages, 'Broken images found on page').toEqual([]);
});

test('Demo 3 (Bug - JS Error): Detects uncaught JavaScript error on page', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto('https://the-internet.herokuapp.com/javascript_error', { waitUntil: 'load' });

  // This will FAIL and show the exact JavaScript error in the report
  expect(pageErrors, 'Uncaught JS errors found').toEqual([]);
});

test('Demo 4 (Error - HTTP 404): Detects missing/broken page URL', async ({ page }) => {
  const res = await page.goto('https://the-internet.herokuapp.com/status_codes/404', {
    waitUntil: 'domcontentloaded',
  });

  // This will FAIL because the server returned 404
  expect(res?.status(), 'Expected HTTP status < 400').toBeLessThan(400);
});
