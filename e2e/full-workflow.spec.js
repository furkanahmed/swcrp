// Full business workflow (ASSIGNMENT section 6.1):
// request -> approve + assign -> schedule -> collect -> final fee ->
// customer pays with Stripe test mode -> recycling -> COMPLETED.

const { test, expect } = require("@playwright/test");
const {
  adminCredentials,
  api,
  dateOnly,
  expectNoBrowserErrors,
  login,
  registerCustomerViaUi,
  testEmail,
  testName,
  watchConsoleErrors,
} = require("./helpers");
const { fillStripeCheckout } = require("./stripe");

test("full workflow: request -> approve -> schedule -> collect -> pay -> recycle -> complete", async ({
  browser,
}) => {
  const categoriesResponse = await api("/api/categories");
  expect(categoriesResponse.status).toBe(200);
  const categories = categoriesResponse.data.categories;
  expect(
    categories.length,
    "At least two active waste categories are needed for this test"
  ).toBeGreaterThanOrEqual(2);
  const [firstCategory, secondCategory] = categories;

  const areasResponse = await api("/api/areas");
  expect(areasResponse.status).toBe(200);
  const area = areasResponse.data.areas[0];
  expect(area, "At least one active service area is needed for this test").toBeTruthy();

  const customer = {
    name: testName("Customer"),
    email: testEmail("customer"),
    phone: "01700003502",
  };
  const operator = {
    name: testName("Operator"),
    email: testEmail("operator"),
    phone: "01700003501",
    password: "E2eOperatorPass1!",
  };
  const admin = adminCredentials();

  const customerContext = await browser.newContext();
  const adminContext = await browser.newContext();
  const operatorContext = await browser.newContext();
  const customerPage = await customerContext.newPage();
  const adminPage = await adminContext.newPage();
  const operatorPage = await operatorContext.newPage();

  const customerErrors = watchConsoleErrors(customerPage);
  const adminErrors = watchConsoleErrors(adminPage);
  const operatorErrors = watchConsoleErrors(operatorPage);

  // State shared between the steps below.
  let requestNumber = "";
  let requestId = "";
  const estimatedWeights = { [firstCategory._id]: 3, [secondCategory._id]: 2 };
  const actualWeights = { [firstCategory._id]: 4, [secondCategory._id]: 5 };

  try {
    await test.step("Customer registers and creates a waste collection request", async () => {
      await registerCustomerViaUi(customerPage, customer);
      await expect(customerPage).toHaveURL(/\/dashboard$/);

      await customerPage.goto("/dashboard/request-pickup");
      await expect(
        customerPage.getByRole("heading", { name: "Request Waste Pickup" })
      ).toBeVisible();

      // Step 1: select two active categories.
      await customerPage.getByLabel(`Select ${firstCategory.name}`).check();
      await customerPage.getByLabel(`Select ${secondCategory.name}`).check();
      await customerPage.getByRole("button", { name: "Continue to quantities" }).click();

      // Step 2: estimated quantities.
      await customerPage.locator(`#weight-${firstCategory._id}`).fill(
        String(estimatedWeights[firstCategory._id])
      );
      await customerPage
        .locator(`#description-${firstCategory._id}`)
        .fill("E2E estimated quantity");
      await customerPage.locator(`#weight-${secondCategory._id}`).fill(
        String(estimatedWeights[secondCategory._id])
      );
      await customerPage
        .getByRole("button", { name: "Continue to pickup information" })
        .click();

      // Step 3: pickup information.
      await customerPage.locator("#pickup-address").fill("House 12, Road 5, E2E Lane");
      await customerPage.locator("#pickup-area").selectOption(area._id);
      await customerPage.locator("#pickup-date").fill(dateOnly(2));
      await customerPage.locator("#pickup-slot").selectOption("10-12");
      await customerPage
        .locator("#pickup-instructions")
        .fill("E2E test instructions: call before arrival.");
      await customerPage.getByRole("button", { name: "Review request" }).click();

      // Step 4: review shows the backend-calculated estimated fee.
      const expectedEstimatedFee =
        estimatedWeights[firstCategory._id] * firstCategory.pricePerKg +
        estimatedWeights[secondCategory._id] * secondCategory.pricePerKg;
      const estimatedFeeText = `$${expectedEstimatedFee.toFixed(2)} USD`;
      await expect(customerPage.getByText(estimatedFeeText).first()).toBeVisible();

      // Step 5: submit.
      await customerPage.getByRole("button", { name: "Submit request" }).click();
      await expect(customerPage.getByText("Request submitted successfully").first()).toBeVisible();

      const confirmationText = await customerPage.locator("main, body").first().innerText();
      const numberMatch = confirmationText.match(/EC-\d{8}-[A-F0-9]{6}/);
      expect(numberMatch, "Confirmation must show a unique request number").toBeTruthy();
      requestNumber = numberMatch[0];

      await expect(customerPage.getByText("REQUESTED").first()).toBeVisible();
      await expect(customerPage.getByText("UNPAID").first()).toBeVisible();
    });

    await test.step("Admin creates an Operator account and approves + assigns the request", async () => {
      await login(adminPage, admin, "/admin/dashboard");

      await adminPage.goto("/admin/operators");
      await adminPage.getByRole("button", { name: "+ Add operator" }).click();
      await adminPage.locator("#operator-name").fill(operator.name);
      await adminPage.locator("#operator-email").fill(operator.email);
      await adminPage.locator("#operator-phone").fill(operator.phone);
      await adminPage.locator("#operator-password").fill(operator.password);
      await adminPage.getByRole("button", { name: "Create operator" }).click();
      await expect(adminPage.getByRole("status").filter({ hasText: "Operator created" })).toBeVisible();
      await expect(adminPage.getByRole("cell", { name: operator.email })).toBeVisible();

      await adminPage.goto("/admin/requests");
      await adminPage.getByPlaceholder("Request no. or customer").fill(requestNumber);
      const adminRow = adminPage.locator("tr", { hasText: requestNumber });
      await expect(adminRow).toBeVisible();
      await adminRow.getByRole("link", { name: "View" }).click();
      await adminPage.waitForURL(/\/admin\/requests\/[a-f0-9]{24}$/);
      requestId = adminPage.url().split("/").pop();

      await expect(adminPage.getByText(requestNumber).first()).toBeVisible();
      await adminPage.getByRole("button", { name: "Approve and assign" }).click();
      const operatorSelect = adminPage.locator("#approve-operator");
      const operatorOption = operatorSelect.locator("option", { hasText: operator.name });
      const operatorId = await operatorOption.getAttribute("value");
      expect(operatorId, "New Operator must be selectable for approval").toBeTruthy();
      await operatorSelect.selectOption(operatorId);
      await adminPage.getByRole("button", { name: "Approve", exact: true }).click();
      await expect(adminPage.getByText("APPROVED").first()).toBeVisible();

      // The Admin sees the assigned operator name on the details page.
      await expect(adminPage.getByText(operator.name).first()).toBeVisible();

      // Customer and Operator were notified.
      await expect(
        adminPage.locator('button[aria-label^="Notifications"]')
      ).toHaveAttribute("aria-label", /unread/);
    });

    await test.step("Operator schedules the pickup, records collection and confirms the final fee", async () => {
      await login(operatorPage, operator, "/operator/dashboard");

      await operatorPage.goto("/operator/requests");
      await operatorPage.getByPlaceholder("Request no. or customer").fill(requestNumber);
      const operatorRow = operatorPage.locator("tr", { hasText: requestNumber });
      await expect(operatorRow).toBeVisible();
      await operatorRow.getByRole("link", { name: "View" }).click();
      await operatorPage.waitForURL(new RegExp(`/operator/requests/${requestId}$`));

      // Request information is visible to the assigned Operator.
      await expect(operatorPage.getByText(customer.name).first()).toBeVisible();
      await expect(operatorPage.getByText("E2E test instructions: call before arrival.").first()).toBeVisible();

      // Confirm pickup schedule -> SCHEDULED.
      await operatorPage.locator("#scheduled-date").fill(dateOnly(2));
      await operatorPage.locator("#scheduled-slot").selectOption("14-16");
      await operatorPage.getByRole("button", { name: "Confirm schedule" }).click();
      await expect(operatorPage.getByText("SCHEDULED").first()).toBeVisible();

      // Record actual collected weights -> COLLECTED.
      await operatorPage.locator("#collection-date").fill(dateOnly(2));
      await operatorPage.locator(`#weight-${firstCategory._id}`).fill(String(actualWeights[firstCategory._id]));
      await operatorPage.locator(`#weight-${secondCategory._id}`).fill(String(actualWeights[secondCategory._id]));
      await operatorPage.locator("#collection-notes").fill("E2E collection notes");
      await operatorPage.getByRole("button", { name: "Save collection" }).click();
      await expect(operatorPage.getByText("COLLECTED").first()).toBeVisible();

      // Final fee is calculated by the backend from saved prices.
      const expectedFinalFee =
        actualWeights[firstCategory._id] * firstCategory.pricePerKg +
        actualWeights[secondCategory._id] * secondCategory.pricePerKg;
      const expectedFinalFeeText = `$${expectedFinalFee.toFixed(2)} USD`;
      await expect(operatorPage.getByRole("heading", { name: "4. Final Fee" })).toBeVisible();
      await expect(operatorPage.getByText(expectedFinalFeeText).first()).toBeVisible();

      // The amount cannot be edited: there is no fee input, only the confirm button.
      await expect(operatorPage.locator('input[name*="fee" i]')).toHaveCount(0);
      await operatorPage.getByRole("button", { name: "Confirm final fee" }).click();
      await expect(operatorPage.getByText("AWAITING PAYMENT").first()).toBeVisible();
    });

    await test.step("Customer pays the final fee through Stripe test Checkout", async () => {
      await customerPage.goto(`/dashboard/requests/${requestId}`);
      await expect(customerPage.getByText("Final collection fee").first()).toBeVisible();
      await customerPage.getByRole("button", { name: "Pay Now" }).click();

      await fillStripeCheckout(customerPage);

      await customerPage.waitForURL(/\/dashboard\/payments\/result\?session_id=/, {
        timeout: 90_000,
      });
      await expect(
        customerPage.getByRole("heading", { name: "Payment successful" })
      ).toBeVisible({ timeout: 30_000 });

      // Request details now show PAID.
      await customerPage.goto(`/dashboard/requests/${requestId}`);
      await expect(customerPage.getByText("PAID").first()).toBeVisible();

      // Payment history lists the verified transaction.
      await customerPage.goto("/dashboard/payments");
      await expect(customerPage.getByRole("rowheader", { name: requestNumber }).first()).toBeVisible();
      await expect(customerPage.getByText(/pi_[A-Za-z0-9]+/).first()).toBeVisible();
    });

    await test.step("Operator records recycling for every category and completes the request", async () => {
      await operatorPage.goto("/operator/recycling");
      await operatorPage.getByPlaceholder("Request no. or customer").fill(requestNumber);
      const recyclingRow = operatorPage.locator("tr", { hasText: requestNumber });
      await expect(recyclingRow).toBeVisible();
      await recyclingRow.getByRole("link", { name: "Record recycling" }).click();
      await operatorPage.waitForURL(new RegExp(`/operator/requests/${requestId}#recycling$`));

      for (const category of [firstCategory, secondCategory]) {
        const actual = actualWeights[category._id];
        const recyclable = Number((actual - 1).toFixed(3));
        const nonRecyclable = 1;
        const group = operatorPage.getByRole("group", {
          name: `${category.name} recycling`,
          exact: true,
        });

        // Wrong split is rejected by the frontend validator.
        await group.locator(`#recyclable-${category._id}`).fill(String(actual));
        await group.locator(`#non-recyclable-${category._id}`).fill(String(nonRecyclable));
        await group.getByRole("button", { name: "Save recycling" }).click();
        await expect(
          group.getByText("must add up to the actual collected weight")
        ).toBeVisible();

        // Correct split saves and marks the category PROCESSED.
        await group.locator(`#recyclable-${category._id}`).fill(String(recyclable));
        await group.locator(`#non-recyclable-${category._id}`).fill(String(nonRecyclable));
        const centerSelect = group.locator(`#center-${category._id}`);
        const centerValue = await centerSelect.locator("option").nth(1).getAttribute("value");
        if (centerValue) await centerSelect.selectOption(centerValue);
        await group.locator(`#processing-status-${category._id}`).selectOption("PROCESSED");
        await group.locator(`#notes-${category._id}`).fill("E2E processing notes");
        await group.getByRole("button", { name: "Save recycling" }).click();

        await expect(
          operatorPage.getByRole("status").filter({ hasText: "Recycling information saved" })
        ).toBeVisible();
        await expect(group.locator("span.badge")).toHaveText("PROCESSED");
      }

      // Every category processed -> completion is enabled.
      const completeButton = operatorPage.getByRole("button", { name: "Mark request COMPLETED" });
      await expect(completeButton).toBeEnabled();
      await completeButton.click();
      await expect(operatorPage.getByText("COMPLETED").first()).toBeVisible();
    });

    await test.step("Customer and Admin see the completed request with recycling summary and notifications", async () => {
      // Customer view.
      await customerPage.goto(`/dashboard/requests/${requestId}`);
      await expect(customerPage.getByText("COMPLETED").first()).toBeVisible();
      await expect(customerPage.getByText("E2E processing notes").first()).toBeVisible();
      await expect(customerPage.getByText("Total recyclable").first()).toBeVisible();

      const customerBell = customerPage.locator('button[aria-label^="Notifications"]');
      await expect(customerBell).toHaveAttribute("aria-label", /Notifications, \d+ unread/);
      await customerBell.click();
      const customerNotifications = customerPage.getByRole("dialog", { name: "Notifications" });
      await expect(customerNotifications.getByText("Collection request approved").first()).toBeVisible();
      await expect(customerNotifications.getByText("Pickup scheduled").first()).toBeVisible();
      await expect(customerNotifications.getByText("Waste collected").first()).toBeVisible();
      await expect(customerNotifications.getByText("Final fee ready").first()).toBeVisible();
      await expect(customerNotifications.getByText("Recycling completed").first()).toBeVisible();

      // Admin view.
      await adminPage.goto(`/admin/requests/${requestId}`);
      await expect(adminPage.getByText("COMPLETED").first()).toBeVisible();
      await expect(adminPage.getByText("E2E processing notes").first()).toBeVisible();
      await expect(adminPage.getByText(/pi_[A-Za-z0-9]+/).first()).toBeVisible();
    });

    await test.step("No browser console errors occurred during the workflow", async () => {
      expectNoBrowserErrors([
        ...customerErrors.map((error) => `[customer] ${error}`),
        ...adminErrors.map((error) => `[admin] ${error}`),
        ...operatorErrors.map((error) => `[operator] ${error}`),
      ]);
    });
  } finally {
    await customerContext.close();
    await adminContext.close();
    await operatorContext.close();
  }
});
