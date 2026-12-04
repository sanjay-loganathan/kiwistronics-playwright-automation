import { test, expect } from '@playwright/test';

// Use installed Google Chrome (Step 1)
test.use(process.env.CI ? {} : { channel: 'chrome' });

test('Login to logout with online payment', async ({ page }) => {
  test.setTimeout(120000);
  // 1–2. Launch Google Chrome & navigate to website
  await page.setViewportSize({ width: 1536, height: 962 });
  await page.goto('https://www.kiwistronics.in/index.php');

  // 3. Click Account / Login
  await page.locator('#kwHeaderAccountBtn').click();

  // 4–5. Enter email and password, then click 'Sign In with Email'
  await page.locator('#kwModalEmailInput').fill('tvkwarriors42@gmail.com');
  await page.locator('#kwModalPasswordInput').fill('prakatheesh123');
  await page.locator('#kwModalSubmitBtn').click();
  await page.locator('#kwModalEmailInput').waitFor({ state: 'hidden', timeout: 15000 });
  

  // 6. Open a category from 'All Categories'
  await page.getByRole('link', { name: /All Categories/i }).click();
  await page.getByRole('link', { name: /Agriculture Drones/i }).first().click();

  // 7. Click a product
  await page.getByRole('link', { name: 'Agri- Drone' }).first().click();

  // 8. Click 'Add to Cart'
  await page.getByRole('button', { name: /Add to Cart/i }).first().click();

  // 9. Cart drawer opens automatically after Add to Cart -> click View Cart and check item, quantity and total
  await page.getByRole('link', { name: /View Cart/i }).click();
  await expect(page.getByText(/Agri- Drone/i).first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/Total/i).first()).toBeVisible();

  // 10. Click the checkout button
  await page.getByRole('button', { name: /Proceed to Checkout/i }).click();

  // 11. Enter delivery address and pincode
  await page.getByRole('button', { name: /Add New Address/i }).click();
  await page.getByRole('textbox', { name: 'Enter your full name' }).fill('sabiisa');
  await page.getByRole('textbox', { name: '-digit mobile' }).fill('9272675351');
  await page.getByRole('textbox', { name: 'Flat / House No., Street,' }).fill('12, Main Street');
  await page.getByRole('textbox', { name: 'e.g. Trichy' }).fill('Trichy');
  await page.getByRole('textbox', { name: '621111' }).fill('621111');
  await page.locator('#addrFormState').fill('Tamil Nadu');
  await page.getByRole('button', { name: 'Save Address & Continue' }).click();

  // Select the newly saved address (first saved address for a new user)
  await page.locator('#kwSavedAddressesList > div').first().click();

  // 12. Select online payment (test mode)
  await page.getByRole('button', { name: /Pay ₹/i }).click();
  const razorpayFrame = page.locator('iframe[src*="razorpay"], iframe.razorpay-checkout-frame').first().contentFrame();

  // Wait for Razorpay "Contact details" dialog if shown and fill mobile number
  const contactMobile = razorpayFrame.getByRole('textbox', { name: 'Mobile number' });
  try {
    await contactMobile.waitFor({ state: 'visible', timeout: 15000 });
    await contactMobile.fill('9272675351');
    await razorpayFrame.getByRole('button', { name: 'Continue' }).click();
  } catch {
    // Contact details dialog did not appear; proceed directly to payment methods
  }

  await razorpayFrame.getByText('Netbanking', { exact: true }).click();

  // 13. Select a bank from Suggested Banks and complete the test payment popup
  const popupPromise = page.waitForEvent('popup');
  await razorpayFrame.getByText('Bank of Baroda - Retail Banking').first().click();
  const paymentPopup = await popupPromise;
  await paymentPopup.getByRole('button', { name: 'Success' }).click();
  await paymentPopup.waitForEvent('close').catch(() => {});

  // 14. Wait for payment processing to finish, then open 'My Orders' and check the order
  await page.locator('.razorpay-container').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
  await page.locator('#kwPaymentLoadingOverlay').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
  await page.goto('https://www.kiwistronics.in/pages/my-orders.php');
  await expect(page).toHaveURL(/my-orders\.php/);
  await expect(
    page.getByText(/Agri- Drone|Order #/i).first()
  ).toBeVisible({ timeout: 15000 });

  // 15. Log out
  await page.locator('#kwHeaderAccountBtn').click();
  await page
    .locator('#kwAccountDropdown')
    .getByRole('link', { name: /Log\s*out|Sign\s*out/i })
    .or(page.locator('#kwAccountDropdown').getByRole('button', { name: /Log\s*out|Sign\s*out/i }))
    .click();
  await expect(page.locator('#kwHeaderAccountBtn')).not.toContainText('Ram', { timeout: 15000 });

  await page.close();
});