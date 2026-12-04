import { test, expect } from '@playwright/test';

// 1. Use installed Google Chrome
test.use(process.env.CI ? {} : { channel: 'chrome' });

test('Login, save to wishlist, move to cart, and complete online payment', async ({ page }) => {
  test.setTimeout(120000);

  // 2. Enter the website URL and navigate
  await page.setViewportSize({ width: 1536, height: 962 });
  await page.goto('https://www.kiwistronics.in/index.php');

  // 3–5. Click Account / Login, enter email & password, and click 'Sign In with Email'
  await page.locator('#kwHeaderAccountBtn').click();
  await page.locator('#kwModalEmailInput').fill('tvkwarriors42@gmail.com');
  await page.locator('#kwModalPasswordInput').fill('prakatheesh123');
  await page.locator('#kwModalSubmitBtn').click();
  await page.locator('#kwModalEmailInput').waitFor({ state: 'hidden', timeout: 15000 });

  // 6. Open a product
  await page.getByRole('link', { name: /All Categories/i }).click();
  await page.getByRole('link', { name: /Agriculture Drones/i }).first().click();
  await page.getByRole('link', { name: 'Agri- Drone' }).first().click();

  // 7. Click 'Save to Wishlist' (if already in wishlist, toggle off first so we test saving)
  const saveWishlistBtn = page.getByRole('button', { name: /Save to Wishlist|Add to Wishlist/i }).first();
  if (!(await saveWishlistBtn.isVisible({ timeout: 3000 }).catch(() => false))) {
    const removeWishlistBtn = page.getByRole('button', { name: /Remove from Wishlist|Saved/i }).first();
    if (await removeWishlistBtn.isVisible().catch(() => false)) {
      await removeWishlistBtn.click();
    }
  }
  await saveWishlistBtn.click();

  // 8. Open Wishlist and move the item to cart
  await page.getByRole('button', { name: /Wishlist/i }).first().click();
  await page.getByRole('button', { name: /Move to Cart|Add to Cart/i }).first().click();

  // Switch to Shopping Cart tab (or open Cart) if not already on Cart
  const shoppingCartTab = page.getByRole('button', { name: /Shopping Cart/i });
  if (await shoppingCartTab.isVisible().catch(() => false)) {
    await shoppingCartTab.click();
  }

  // 9. Click the checkout button
  await page.getByRole('button', { name: /Proceed to Checkout/i }).click();

  // 10. Enter delivery address and pincode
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

  // 11. Select online payment (test mode)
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

  // 12. Complete the test payment
  const popupPromise = page.waitForEvent('popup');
  await razorpayFrame.getByText('Bank of Baroda - Retail Banking').first().click();
  const paymentPopup = await popupPromise;
  await paymentPopup.getByRole('button', { name: 'Success' }).click();
  await paymentPopup.waitForEvent('close').catch(() => {});

  // Wait for payment verification overlay to finish
  await page.locator('.razorpay-container').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
  await page.locator('#kwPaymentLoadingOverlay').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
});
