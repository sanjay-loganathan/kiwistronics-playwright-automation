import { test, expect } from '@playwright/test';

// 1. Use installed Google Chrome
test.use(process.env.CI ? {} : { channel: 'chrome' });

test('Guest add to cart, sign in at checkout, and complete online payment', async ({ page }) => {
  test.setTimeout(120000);

  // 2. Enter the website URL and navigate
  await page.setViewportSize({ width: 1536, height: 962 });
  await page.goto('https://www.kiwistronics.in/index.php');

  // 3. Open a category from 'All Categories'
  await page.getByRole('link', { name: /All Categories/i }).click();
  await page.getByRole('link', { name: /Agriculture Drones/i }).first().click();

  // 4. Click a product
  await page.getByRole('link', { name: 'Agri- Drone' }).first().click();

  // 5. Click 'Add to Cart'
  await page.getByRole('button', { name: /Add to Cart/i }).first().click();

  // 6. Open Cart (cart drawer opens automatically -> View Cart) and check item, quantity and total
  await page.getByRole('link', { name: /View Cart/i }).click();
  await expect(page.getByText(/Agri- Drone/i).first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/Total/i).first()).toBeVisible();

  // 7. Click the checkout button (prompts sign-in for guest user)
  await page.getByRole('button', { name: /Proceed to Checkout/i }).click();

  // 8. Sign in when asked
  await page.locator('#kwModalEmailInput').waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('#kwModalEmailInput').fill('tvkwarriors42@gmail.com');
  await page.locator('#kwModalPasswordInput').fill('prakatheesh123');
  await page.locator('#kwModalSubmitBtn').click();
  await page.locator('#kwModalEmailInput').waitFor({ state: 'hidden', timeout: 15000 });

  // 9. Check that cart items are retained
  await expect(page.getByText(/Agri- Drone/i).first()).toBeVisible({ timeout: 15000 });

  // 10. Click the checkout button (if still on Cart page after sign-in)
  const addNewAddressBtn = page.getByRole('button', { name: /Add New Address/i });
  const checkoutBtn = page.getByRole('button', { name: /Proceed to Checkout/i });
  await expect(addNewAddressBtn.or(checkoutBtn)).toBeVisible({ timeout: 15000 });
  if (await checkoutBtn.isVisible()) {
    await checkoutBtn.click();
  }

  // 11. Enter delivery address and pincode
  await page.getByRole('button', { name: /Add New Address/i }).click();
  await page.getByRole('textbox', { name: 'Enter your full name' }).fill('sabiisa');
  await page.getByRole('textbox', { name: '-digit mobile' }).fill('9272675351');
  await page.getByRole('textbox', { name: 'Flat / House No., Street,' }).fill('12, Main Street');
  await page.getByRole('textbox', { name: 'e.g. Trichy' }).fill('Trichy');
  await page.getByRole('textbox', { name: '621111' }).fill('621111');
  await page.locator('#addrFormState').fill('Tamil Nadu');
  await page.getByRole('button', { name: 'Save Address & Continue' }).click();

  // Select the saved address
  await page.locator('#kwSavedAddressesList > div').first().click();

  // 12. Select online payment (test mode)
  await page.getByRole('button', { name: /Pay ₹/i }).click();
  const razorpayFrame = page
    .locator('iframe[src*="razorpay"], iframe.razorpay-checkout-frame')
    .first()
    .contentFrame();

  const contactMobile = razorpayFrame.getByRole('textbox', { name: 'Mobile number' });
  try {
    await contactMobile.waitFor({ state: 'visible', timeout: 15000 });
    await contactMobile.fill('9272675351');
    await razorpayFrame.getByRole('button', { name: 'Continue' }).click();
  } catch {
    // Contact details dialog did not appear; proceed directly to payment methods
  }

  await razorpayFrame.getByText('Netbanking', { exact: true }).click();

  // 13. Complete the test payment
  const popupPromise = page.waitForEvent('popup');
  await razorpayFrame.getByText('Bank of Baroda - Retail Banking').first().click();
  const paymentPopup = await popupPromise;
  await paymentPopup.getByRole('button', { name: 'Success' }).click();
  await paymentPopup.waitForEvent('close').catch(() => {});

  // Wait for payment verification overlay to finish
  await page.locator('.razorpay-container').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
  await page.locator('#kwPaymentLoadingOverlay').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
});
