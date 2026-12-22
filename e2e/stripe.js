// Helpers for Stripe's hosted Checkout page (test mode, public test card).
// The page belongs to Stripe, not to our app, so the tests only navigate it
// the same way a real user would.

const { expect } = require("@playwright/test");

const STRIPE_TEST_CARD = {
  number: "4242 4242 4242 4242",
  expiry: "12 / 34",
  cvc: "123",
  name: "E2E Customer",
};

async function waitForUrl(page, pattern) {
  await page.waitForURL(pattern, { timeout: 60_000 });
}

// Stripe renders its fields inside nested iframes on js.stripe.com. Playwright
// does not allow mixing frameLocator with .or(), so find the actual Frame
// object by polling page.frames().
async function waitForFrame(page, selector, timeout = 45_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      if (!frame.url().startsWith("https://js.stripe.com/")) continue;
      if ((await frame.locator(selector).count().catch(() => 0)) > 0) {
        return frame;
      }
    }
    if ((await page.locator(selector).count().catch(() => 0)) > 0) {
      return page.mainFrame();
    }
    await page.waitForTimeout(250);
  }
  throw new Error(`Stripe Checkout field ${selector} did not appear in time.`);
}

async function waitForStripeCheckout(page) {
  await waitForUrl(page, /^https:\/\/checkout\.stripe\.com\//);
  const frame = await waitForFrame(
    page,
    "#payment-numberInput, #cardNumber"
  );
  const cardNumber = frame
    .locator("#payment-numberInput")
    .or(frame.locator("#cardNumber"))
    .first();
  await expect(cardNumber).toBeVisible({ timeout: 20_000 });
  return frame;
}

// Stripe sometimes offers to charge in the customer's local currency (BDT);
// switch back to USD so the test pays the same amount the app calculated.
async function chooseUsdIfOffered(page) {
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      if (!frame.url().includes("elements-inner-currency-selector")) continue;
      const usdLabel = frame.locator('label[for="currency-usd"]');
      if ((await usdLabel.count().catch(() => 0)) > 0) {
        await usdLabel.click().catch(() => {});
        await page.waitForTimeout(750);
        return;
      }
    }
    await page.waitForTimeout(250);
  }
}

async function fillStripeCheckout(page) {
  await waitForStripeCheckout(page);
  await chooseUsdIfOffered(page);

  const frame = await waitForFrame(
    page,
    "#payment-numberInput, #cardNumber"
  );

  async function field(newId, oldId, value) {
    const input = frame.locator(newId).or(frame.locator(oldId)).first();
    await input.waitFor({ state: "visible", timeout: 20_000 });
    await input.fill(value);
  }

  await field("#payment-numberInput", "#cardNumber", STRIPE_TEST_CARD.number);
  await field("#payment-expiryInput", "#cardExpiry", STRIPE_TEST_CARD.expiry);
  await field("#payment-cvcInput", "#cardCvc", STRIPE_TEST_CARD.cvc);
  await field("#payment-nameInput", "#billingName", STRIPE_TEST_CARD.name);

  const postalCode = frame
    .locator("#payment-postalCodeInput")
    .or(frame.locator("#billingPostalCode"))
    .first();
  if (await postalCode.isVisible().catch(() => false)) {
    await postalCode.fill("1000");
  }

  await frame
    .locator('button[data-testid="payment-form-submit-button"]')
    .or(frame.locator('button[data-testid="hosted-payment-submit-button"]'))
    .first()
    .click();
}

// Clicks the back arrow on Stripe Checkout, which returns to our app's
// cancel_url (the payment result page with cancelled=1).
async function clickStripeBack(page) {
  await waitForUrl(page, /^https:\/\/checkout\.stripe\.com\//);
  const backLink = page.locator('a[href*="cancelled=1"]').first();
  await backLink.waitFor({ state: "visible", timeout: 45_000 });
  await backLink.click();
}

module.exports = {
  clickStripeBack,
  fillStripeCheckout,
  waitForStripeCheckout,
};
