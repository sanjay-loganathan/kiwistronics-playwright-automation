import { test, expect } from '@playwright/test';

const PAGES_TO_SCAN = [
  'https://www.kiwistronics.in/index.php',
  'https://www.kiwistronics.in/pages/products.php',
  'https://www.kiwistronics.in/pages/kits.php',
  'https://www.kiwistronics.in/pages/lab-setup.php',
  'https://www.kiwistronics.in/pages/blog.php',
  'https://www.kiwistronics.in/pages/resources.php',
  'https://www.kiwistronics.in/category/agriculture-drones',
  'https://www.kiwistronics.in/pages/product-detail.php?id=71',
  'https://www.kiwistronics.in/pages/cart.php',
];

// Run tests sequentially (1 worker) so parallel requests don't overload the server
test.describe.configure({ mode: 'default' });

test('Scan kiwistronics.in for JS, network, image, and layout bugs', async ({ page }) => {
  test.setTimeout(120000);

  for (const url of PAGES_TO_SCAN) {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const httpErrors: string[] = [];

    const onPageError = (err: Error) => pageErrors.push(err.message);
    const onConsole = (msg: { type: () => string; text: () => string }) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    };
    const onResponse = (res: { status: () => number; url: () => string }) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        httpErrors.push(`${res.status()} -> ${res.url()}`);
      }
    };

    page.on('pageerror', onPageError);
    page.on('console', onConsole);
    page.on('response', onResponse);

    await page.setViewportSize({ width: 1536, height: 962 });
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1000);

    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img'))
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.getAttribute('src') || img.src)
    );

    await page.setViewportSize({ width: 375, height: 812 });
    const hasMobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );

    page.off('pageerror', onPageError);
    page.off('console', onConsole);
    page.off('response', onResponse);

    expect(response?.status(), `${url} status`).toBeLessThan(400);
    expect(pageErrors, `${url} uncaught JS errors`).toEqual([]);
    expect(consoleErrors, `${url} console errors`).toEqual([]);
    expect(httpErrors, `${url} HTTP >= 400 errors`).toEqual([]);
    expect(brokenImages, `${url} broken images`).toEqual([]);
    expect(hasMobileOverflow, `${url} mobile horizontal overflow`).toBe(false);
  }
});

test('Negative check: invalid login stays on modal and does not sign in', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 962 });
  await page.goto('https://www.kiwistronics.in/index.php', { waitUntil: 'domcontentloaded', timeout: 30000 });

  await page.locator('#kwHeaderAccountBtn').click();
  await page.locator('#kwModalEmailInput').fill('tvkwarriors42@gmail.com');
  await page.locator('#kwModalPasswordInput').fill('wrong_password_123');
  await page.locator('#kwModalSubmitBtn').click();

  await page.waitForTimeout(1500);
  await expect(page.locator('#kwModalEmailInput')).toBeVisible();
  await expect(page.locator('#kwHeaderAccountBtn')).not.toContainText('Ram');
});

test('Negative check: empty cart shows empty state without active checkout', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 962 });
  await page.goto('https://www.kiwistronics.in/pages/cart.php', { waitUntil: 'domcontentloaded', timeout: 30000 });

  await expect(page.getByText(/empty|no items|start shopping/i).first()).toBeVisible({ timeout: 10000 });
});


test('Broken links check: key navigation & footer links return HTTP < 400', async ({ page, request }) => {
  test.setTimeout(120000);

  await page.goto('https://www.kiwistronics.in/index.php', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });

  const links = await page.evaluate(() => {
    const anchors = Array.from(
      document.querySelectorAll('header a[href], nav a[href], footer a[href]')
    );

    const urls = anchors
      .map(a => (a as HTMLAnchorElement).href)
      .filter(href =>
        href.startsWith('https://www.kiwistronics.in/') &&
        !href.includes('#')
      );

    return Array.from(new Set(urls)).slice(0, 20);
  });

  const brokenLinks: string[] = [];

  for (const url of links) {
    try {
      // Use GET instead of HEAD
      const response = await request.get(url, {
        timeout: 20000
      });

      const status = response.status();

      console.log(`${status} -> ${url}`);

      if (status >= 400) {
        brokenLinks.push(`${status} -> ${url}`);
      }

    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : String(error);

      brokenLinks.push(`REQUEST FAILED -> ${url} | ${message}`);
    }
  }

  console.log('Total links checked:', links.length);
  console.log('Broken links:', brokenLinks);

  expect(
    brokenLinks,
    'Broken internal links on homepage'
  ).toEqual([]);
});


test('Negative check: searching for non-existent product handles empty results cleanly', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.setViewportSize({ width: 1536, height: 962 });
  await page.goto('https://www.kiwistronics.in/index.php', { waitUntil: 'domcontentloaded', timeout: 30000 });

  const searchBox = page.getByRole('textbox', { name: /Search/i }).first();
  await searchBox.fill('xyznonexistentproduct999');
  await searchBox.press('Enter');

  await page.waitForLoadState('domcontentloaded');
  await expect(page.getByText(/no products|0 products|not found/i).first()).toBeVisible({ timeout: 10000 });
  expect(pageErrors, 'Uncaught JS errors during empty search').toEqual([]);
});
