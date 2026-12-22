// Payment cancel + retry (Stripe test mode):
// Pay Now -> cancel on Stripe -> FAILED attempt -> request stays
// AWAITING_PAYMENT -> Retry payment -> PAID, with only one successful payment.

const { test, expect } = require("@playwright/test");
const {
  adminCredentials,
  api,
  createOperatorViaApi,
  dateOnly,
  expectNoBrowserErrors,
  getJwt,
  registerCustomerViaUi,
  signInViaApi,
  testEmail,
  testName,
  watchConsoleErrors,
} = require("./helpers");
const { clickStripeBack, fillStripeCheckout } = require("./stripe");

async function paymentsForRequest(customerToken, requestId) {
  const result = await api("/api/payments?limit=50", { token: customerToken });
  expect(result.status).toBe(200);
  return result.data.payments.filter((payment) => payment.request._id === requestId);
}

test("payment cancel then retry: one failed attempt, one successful payment, no duplicate charge", async ({
  browser,
}) => {
  const categoriesResponse = await api("/api/categories");
  expect(categoriesResponse.status).toBe(200);
  const category = categoriesResponse.data.categories[0];
  expect(category, "At least one active waste category is needed").toBeTruthy();

  const areasResponse = await api("/api/areas");
  expect(areasResponse.status).toBe(200);
  const area = areasResponse.data.areas[0];
  expect(area, "At least one active service area is needed").toBeTruthy();

  const customer = {
    name: testName("Pay Customer"),
    email: testEmail("pay-customer"),
    phone: "01700003503",
  };
  const operator = {
    name: testName("Pay Operator"),
    email: testEmail("pay-operator"),
    phone: "01700003504",
    password: "E2eOperatorPass1!",
  };
  const admin = adminCredentials();

  const customerContext = await browser.newContext();
  const customerPage = await customerContext.newPage();

  const customerErrors = watchConsoleErrors(customerPage);

  let requestId = "";
  let requestNumber = "";
  let finalFee = 0;
  let firstSessionId = "";
  let secondSessionId = "";
  let operatorToken = "";

  try {
    await test.step("Prepare a request in AWAITING_PAYMENT through the real APIs", async () => {
      await registerCustomerViaUi(customerPage, customer);
      const customerToken = await getJwt(customerPage);

      const created = await api("/api/requests", {
        method: "POST",
        token: customerToken,
        body: {
          categories: [
            { categoryId: category._id, estimatedWeight: 2, description: "E2E cancel/retry request" },
          ],
          areaId: area._id,
          pickupAddress: "House 9, Road 3, E2E Cancel Lane",
          preferredDate: dateOnly(2),
          preferredTimeSlot: "10-12",
          instructions: "E2E cancel and retry payment request",
        },
      });
      expect(created.status).toBe(201);
      requestId = created.data.request._id;
      requestNumber = created.data.request.requestNumber;

      const adminSession = await signInViaApi(admin);
      await createOperatorViaApi(adminSession.cookie, operator);

      const operators = await api(
        `/api/admin/operators?search=${encodeURIComponent(operator.email)}`,
        { token: adminSession.token }
      );
      expect(operators.status).toBe(200);
      const createdOperator = operators.data.operators.find(
        (item) => item.email === operator.email
      );
      expect(createdOperator, "Temp operator must exist").toBeTruthy();

      const approved = await api(`/api/admin/requests/${requestId}/approve`, {
        method: "PATCH",
        token: adminSession.token,
        body: { operatorId: createdOperator._id },
      });
      expect(approved.status).toBe(200);

      const operatorSession = await signInViaApi(operator);
      operatorToken = operatorSession.token;

      const scheduled = await api(`/api/operator/requests/${requestId}/schedule`, {
        method: "PATCH",
        token: operatorToken,
        body: { scheduledDate: dateOnly(2), scheduledTimeSlot: "12-14" },
      });
      expect(scheduled.status).toBe(200);

      const collected = await api(`/api/operator/requests/${requestId}/collect`, {
        method: "PATCH",
        token: operatorToken,
        body: {
          collectionDate: dateOnly(2),
          categories: [{ categoryId: category._id, actualWeight: 4 }],
          collectionNotes: "E2E collect notes for payment test",
        },
      });
      expect(collected.status).toBe(200);

      const feeConfirmed = await api(`/api/operator/requests/${requestId}/confirm-fee`, {
        method: "PATCH",
        token: operatorToken,
        body: {},
      });
      expect(feeConfirmed.status).toBe(200);

      const details = await api(`/api/requests/${requestId}`, { token: customerToken });
      expect(details.status).toBe(200);
      expect(details.data.request.status).toBe("AWAITING_PAYMENT");
      expect(details.data.request.requestNumber).toBe(requestNumber);
      finalFee = details.data.request.finalFee;
      expect(finalFee).toBeGreaterThanOrEqual(0.5);
    });

    await test.step("Customer cancels on Stripe Checkout: payment FAILED, request still payable", async () => {
      const customerToken = await getJwt(customerPage);

      await customerPage.goto(`/dashboard/requests/${requestId}`);
      await expect(customerPage.getByText(`$${finalFee.toFixed(2)} USD`).first()).toBeVisible();
      await customerPage.getByRole("button", { name: "Pay Now" }).click();

      await clickStripeBack(customerPage);

      await customerPage.waitForURL(/\/dashboard\/payments\/result\?.*cancelled=1/, {
        timeout: 60_000,
      });
      await expect(
        customerPage.getByRole("heading", { name: "Payment cancelled" })
      ).toBeVisible({ timeout: 30_000 });

      await expect(customerPage.getByText("Payment cancelled by customer.").first()).toBeVisible();
      await expect(customerPage.getByText("FAILED").first()).toBeVisible();

      // Backend state after cancel: no money was taken and retry is possible.
      const details = await api(`/api/requests/${requestId}`, { token: customerToken });
      expect(details.status).toBe(200);
      expect(details.data.request.status).toBe("AWAITING_PAYMENT");
      expect(details.data.request.paymentStatus).toBe("FAILED");

      const payments = await paymentsForRequest(customerToken, requestId);
      expect(payments).toHaveLength(1);
      expect(payments[0].status).toBe("FAILED");
      expect(payments[0].amount).toBe(finalFee);
      expect(payments[0].failureReason).toBe("Payment cancelled by customer.");
      firstSessionId = payments[0].sessionId;
    });

    await test.step("Customer retries payment and completes it with the Stripe test card", async () => {
      const customerToken = await getJwt(customerPage);

      await customerPage.getByRole("link", { name: "Go to request" }).click();
      await customerPage.waitForURL(new RegExp(`/dashboard/requests/${requestId}$`));
      await expect(
        customerPage.getByText("Your previous payment attempt did not complete.")
      ).toBeVisible();

      await customerPage.getByRole("button", { name: "Retry payment" }).click();
      await fillStripeCheckout(customerPage);

      await customerPage.waitForURL(/\/dashboard\/payments\/result\?session_id=/, {
        timeout: 90_000,
      });
      await expect(
        customerPage.getByRole("heading", { name: "Payment successful" })
      ).toBeVisible({ timeout: 30_000 });

      const details = await api(`/api/requests/${requestId}`, { token: customerToken });
      expect(details.status).toBe(200);
      expect(details.data.request.status).toBe("PAID");
      expect(details.data.request.paymentStatus).toBe("PAID");

      const payments = await paymentsForRequest(customerToken, requestId);
      expect(payments).toHaveLength(2);
      const failed = payments.find((payment) => payment.status === "FAILED");
      const paid = payments.find((payment) => payment.status === "PAID");
      expect(failed.sessionId).toBe(firstSessionId);
      expect(paid.sessionId).not.toBe(firstSessionId);
      expect(paid.amount).toBe(finalFee);
      expect(paid.transactionId).toMatch(/^pi_/);
      expect(paid.paidAt).toBeTruthy();
      secondSessionId = paid.sessionId;

      // Request page now shows PAID and no payment button remains.
      await customerPage.goto(`/dashboard/requests/${requestId}`);
      await expect(customerPage.getByText("PAID").first()).toBeVisible();
      await expect(customerPage.getByRole("button", { name: /Pay Now|Retry payment/ })).toHaveCount(0);
    });

    await test.step("Duplicate/replayed payment requests cannot charge again", async () => {
      const customerToken = await getJwt(customerPage);

      // Verifying the paid session again is idempotent.
      const verifyAgain = await api("/api/payments/verify", {
        method: "POST",
        token: customerToken,
        body: { sessionId: secondSessionId },
      });
      expect(verifyAgain.status).toBe(200);
      expect(verifyAgain.data.paid).toBe(true);
      expect(verifyAgain.data.payment.status).toBe("PAID");
      expect((await paymentsForRequest(customerToken, requestId))).toHaveLength(2);

      // Starting a new checkout for the same request is rejected.
      const checkoutAgain = await api("/api/payments/checkout", {
        method: "POST",
        token: customerToken,
        body: { requestId },
      });
      expect(checkoutAgain.status).toBe(409);
      expect(checkoutAgain.data.success).toBe(false);
      expect((await paymentsForRequest(customerToken, requestId))).toHaveLength(2);

      // Replaying the old cancelled session cannot mark anything paid.
      const verifyOld = await api("/api/payments/verify", {
        method: "POST",
        token: customerToken,
        body: { sessionId: firstSessionId },
      });
      expect(verifyOld.status).toBe(409);
      expect(verifyOld.data.success).toBe(false);

      // A completed payment can never be cancelled.
      const cancelPaid = await api("/api/payments/cancel", {
        method: "POST",
        token: customerToken,
        body: { sessionId: secondSessionId },
      });
      expect(cancelPaid.status).toBe(409);
      expect(cancelPaid.data.success).toBe(false);

      const details = await api(`/api/requests/${requestId}`, { token: customerToken });
      expect(details.data.request.status).toBe("PAID");
      expect(details.data.request.paymentStatus).toBe("PAID");
    });

    await test.step("Recycling validation rejects bad records on the paid request", async () => {
      const customerToken = await getJwt(customerPage);
      const recyclePath = `/api/operator/requests/${requestId}/recycling`;
      const completePath = `/api/operator/requests/${requestId}/complete`;

      // The single category was collected with an actual weight of 4 kg.
      const invalidRecords = [
        {
          label: "missing weights",
          body: { categoryId: category._id },
          field: "weights",
          message: "Enter valid recyclable and non-recyclable weights.",
        },
        {
          label: "negative recyclable weight",
          body: { categoryId: category._id, recyclableWeight: -1, nonRecyclableWeight: 5 },
          field: "weights",
          message: "Weights cannot be negative.",
        },
        {
          label: "weight above actual collected weight",
          body: { categoryId: category._id, recyclableWeight: 5, nonRecyclableWeight: 0 },
          field: "weights",
          message: "Weights cannot exceed the actual collected weight.",
        },
        {
          label: "weights that do not add up to actual weight",
          body: { categoryId: category._id, recyclableWeight: 2, nonRecyclableWeight: 1 },
          field: "weights",
          message:
            "Recyclable and non-recyclable weights must add up to the actual collected weight.",
        },
        {
          label: "invalid category id",
          body: { categoryId: "not-an-id", recyclableWeight: 2, nonRecyclableWeight: 2 },
          field: "categoryId",
          message: "Select a valid waste category.",
        },
        {
          label: "category not in the request",
          body: {
            categoryId: "000000000000000000000000",
            recyclableWeight: 2,
            nonRecyclableWeight: 2,
          },
          field: "categoryId",
          message: "Selected category does not belong to this request.",
        },
        {
          label: "invalid recycling center id",
          body: {
            categoryId: category._id,
            recyclableWeight: 2,
            nonRecyclableWeight: 2,
            recyclingCenterId: "not-an-id",
          },
          field: "recyclingCenterId",
          message: "Select a valid recycling center.",
        },
        {
          label: "unknown recycling center",
          body: {
            categoryId: category._id,
            recyclableWeight: 2,
            nonRecyclableWeight: 2,
            recyclingCenterId: "000000000000000000000000",
          },
          field: "recyclingCenterId",
          message: "Select an active recycling center.",
        },
        {
          label: "non-text processing notes",
          body: {
            categoryId: category._id,
            recyclableWeight: 2,
            nonRecyclableWeight: 2,
            notes: 123,
          },
          field: "notes",
          message: "Processing notes must be text.",
        },
        {
          label: "processing notes too long",
          body: {
            categoryId: category._id,
            recyclableWeight: 2,
            nonRecyclableWeight: 2,
            notes: "x".repeat(501),
          },
          field: "notes",
          message: "Processing notes must be 500 characters or less.",
        },
        {
          label: "invalid processing status",
          body: {
            categoryId: category._id,
            recyclableWeight: 2,
            nonRecyclableWeight: 2,
            processingStatus: "DONE",
          },
          field: "processingStatus",
          message: "Processing status must be PENDING or PROCESSED.",
        },
      ];

      for (const testCase of invalidRecords) {
        const response = await api(recyclePath, {
          method: "PATCH",
          token: operatorToken,
          body: testCase.body,
        });
        expect(response.status, testCase.label).toBe(400);
        expect(response.data?.success, testCase.label).toBe(false);
        expect(response.data?.errors?.[testCase.field], testCase.label).toBe(testCase.message);
      }

      // No invalid attempt saved a recycling record or completed the request.
      const beforeComplete = await api(`/api/requests/${requestId}`, { token: customerToken });
      expect(beforeComplete.data.request.status).toBe("PAID");
      expect(beforeComplete.data.request.recycling.records).toHaveLength(0);

      // A PAID request cannot be completed until every category is PROCESSED.
      const completeEarly = await api(completePath, {
        method: "PATCH",
        token: operatorToken,
        body: {},
      });
      expect(completeEarly.status).toBe(409);
      expect(completeEarly.data?.message).toBe(
        "Mark every waste category as PROCESSED before completing the request."
      );
      const stillPaid = await api(`/api/requests/${requestId}`, { token: customerToken });
      expect(stillPaid.data.request.status).toBe("PAID");
    });

    await test.step("No browser console errors occurred during the payment flow", async () => {
      expectNoBrowserErrors(customerErrors);
    });
  } finally {
    await customerContext.close();
  }
});
