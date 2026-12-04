import { chromium , test, expect } from '@playwright/test';

test('Launch browser', async ({ page }) => {

    await page.goto('https://www.google.com/');
    await page.goto('https://www.kiwistronics.in/index.php');

    console.log('Browserr width: ' + page.viewportSize()?.width);
    console.log('Browser height: ' + page.viewportSize()?.height);
    console.log('Browser size: ' + page.viewportSize()?.width + ' x ' + page.viewportSize()?.height);

    await page.setViewportSize({ width: 1536, height: 962 });

    await page.locator('#kwHeaderAccountBtn').click();

    await page.locator('#kwModalEmailInput').waitFor({
        state: 'visible'
    });

      await page.locator('#kwModalEmailInput')
        .fill('tvkwarriors42@gmail.com');
    await page.locator('#kwModalPasswordInput').fill('prakatheesh123');

    await page.locator('#kwModalSubmitBtn').click();
    await page.locator('#kwModalEmailInput').waitFor({ state: 'hidden', timeout: 15000 });

    await page.locator('#kwHeaderAccountBtn').click();
        
    await page.locator('//*[@id="kwAccountDropdown"]/a').click();

    await page.waitForTimeout(5000);

   await page.close();


})