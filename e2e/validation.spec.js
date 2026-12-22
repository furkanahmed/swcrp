// Frontend + backend validation tests:
// - HTML/JS validation in the register, login and request-pickup wizard forms
// - Better Auth validation (duplicate email, short password, role escalation)
// - Express API validation for requests, approvals, scheduling, collection,
//   payments, categories, areas, operators and profile
// - Browser console stays clean (expected API 4xx responses excluded).

const { test, expect } = require("@playwright/test");
const {
  BASE_URL,
  TEST_PASSWORD,
  adminCredentials,
  api,
  createOperatorViaApi,
  dateOnly,
  expectNoBrowserErrors,
  getJwt,
  newSignedInContext,
  signInViaApi,
  signUpViaApi,
  testEmail,
  testName,
  wait,
  watchConsoleErrors,
} = require("./helpers");

async function postAuth(pathname, body) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await fetch(`${BASE_URL}${pathname}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify(body),
    });
    if (response.status === 429) {
      await wait(6_000);
      continue;
    }
    return { status: response.status, data: await response.json().catch(() => null) };
  }
  throw new Error(`${pathname} kept getting rate limited.`);
}

// Submit a login/register form and read the visible daisyUI alert. Retries
// when Better Auth's rate limit answers "Too many requests".
async function submitAndExpectAlert(page, buttonName, pattern) {
  const alert = page.locator('.alert[role="alert"]').first();
  let previousText = "";

  for (let attempt = 0; attempt < 6; attempt += 1) {
    await page.getByRole("button", { name: buttonName, exact: true }).click();
    const changed = await page
      .waitForFunction(
        (previous) => {
          const element = document.querySelector('.alert[role="alert"]');
          if (!element) return false;
          const text = (element.textContent || "").trim();
          return text.length > 0 && text !== previous;
        },
        previousText,
        { timeout: 20_000 }
      )
      .then(() => true)
      .catch(() => false);

    const text = (await alert.innerText().catch(() => "")).trim();
    if (changed || text) {
      if (/too many|rate limit/i.test(text)) {
        previousText = text;
        await wait(11_000);
        continue;
      }
      expect(text, `alert after clicking "${buttonName}"`).toMatch(pattern);
      return text;
    }
    throw new Error(`No alert appeared after clicking "${buttonName}".`);
  }
  throw new Error(`"${buttonName}" kept getting rate limited.`);
}

test.describe("frontend and backend validation", () => {
  test("auth forms validate input and Better Auth rejects bad sign-ups", async ({ page }) => {
    const errors = watchConsoleErrors(page);

    const existing = {
      name: testName("Validation User"),
      email: testEmail("validation-user"),
      phone: "01700003508",
      password: TEST_PASSWORD,
    };
    await signUpViaApi(existing);

    // 1. Register page: password shorter than 8 characters is blocked by the
    // browser's built-in validation (minLength), no request is sent.
    await page.goto("/register");
    await page.getByLabel("Full name").fill(testName("Short Password"));
    await page.getByLabel("Email address").fill(testEmail("short-ui"));
    await page.getByLabel("Phone number").fill("01700003509");
    await page.getByLabel("Password").fill("short7!");
    await page.getByRole("button", { name: "Register as customer" }).click();
    await expect(page).toHaveURL(/\/register$/);
    expect(
      await page.locator("#password").evaluate((input) => input.validity.tooShort)
    ).toBe(true);
    await expect(page.locator('.alert[role="alert"]')).toHaveCount(0);

    // 2. Login page: wrong password shows the server error and stays on /login.
    await page.goto("/login");
    await page.getByLabel("Email address").fill(existing.email);
    await page.getByLabel("Password").fill("WrongPassword123!");
    await submitAndExpectAlert(page, "Sign in", /invalid email or password/i);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator("#password")).toHaveValue("WrongPassword123!");

    // 3. Register page: duplicate email shows the Better Auth error.
    await page.goto("/register");
    await page.getByLabel("Full name").fill(existing.name);
    await page.getByLabel("Email address").fill(existing.email);
    await page.getByLabel("Phone number").fill(existing.phone);
    await page.getByLabel("Password").fill(existing.password);
    await submitAndExpectAlert(page, "Register as customer", /already exists/i);
    await expect(page).toHaveURL(/\/register$/);

    // 4. Backend auth validation (same rules without the browser form).
    const duplicate = await postAuth("/api/auth/sign-up/email", existing);
    expect(duplicate.status).toBe(422);
    expect(duplicate.data?.code).toBe("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL");
    expect(duplicate.data?.message).toMatch(/already exists/i);

    const shortPassword = await postAuth("/api/auth/sign-up/email", {
      name: testName("Short Password"),
      email: testEmail("short-api"),
      phone: "01700003510",
      password: "short",
    });
    expect(shortPassword.status).toBe(400);
    expect(shortPassword.data?.code).toBe("PASSWORD_TOO_SHORT");

    // Public sign-up can never choose its own role.
    const roleAttempt = await postAuth("/api/auth/sign-up/email", {
      name: testName("Role Attempt"),
      email: testEmail("admin-attempt"),
      phone: "01700003511",
      password: TEST_PASSWORD,
      role: "admin",
    });
    expect(roleAttempt.status).toBe(400);
    expect(roleAttempt.data?.message).toMatch(/role is not allowed/i);
    const adminAttemptSignIn = await postAuth("/api/auth/sign-in/email", {
      email: testEmail("admin-attempt"),
      password: TEST_PASSWORD,
    });
    expect(adminAttemptSignIn.status).toBe(401);

    // A normal public sign-up is always a customer.
    const session = await signInViaApi(existing);
    const me = await api("/api/me", { token: session.token });
    expect(me.status).toBe(200);
    expect(me.data.user.role).toBe("customer");

    expectNoBrowserErrors(errors);
  });

  test("request wizard validates every step before submitting", async ({ browser }) => {
    const categoriesResponse = await api("/api/categories");
    expect(categoriesResponse.status).toBe(200);
    const category = categoriesResponse.data.categories[0];
    expect(category).toBeTruthy();
    const areasResponse = await api("/api/areas");
    expect(areasResponse.status).toBe(200);
    const area = areasResponse.data.areas[0];
    expect(area).toBeTruthy();

    const customer = {
      name: testName("Wizard User"),
      email: testEmail("wizard-user"),
      phone: "01700003512",
      password: TEST_PASSWORD,
    };
    await signUpViaApi(customer);
    const context = await newSignedInContext(browser, customer);
    const page = await context.newPage();
    const errors = watchConsoleErrors(page);

    try {
      await page.goto("/dashboard/request-pickup");
      await expect(page.getByRole("button", { name: "Continue to quantities" })).toBeVisible();

      // Step 1: category is required.
      await page.getByRole("button", { name: "Continue to quantities" }).click();
      await expect(page.locator("#category-selection-error")).toHaveText(
        "Select at least one waste category to continue."
      );

      // Select a category and go to step 2.
      await page.getByLabel(`Select ${category.name}`, { exact: true }).check();
      await page.getByRole("button", { name: "Continue to quantities" }).click();

      const weightInput = page.locator(`#weight-${category._id}`);
      const weightError = page.locator(`#weight-${category._id}-error`);
      const continueToPickup = page.getByRole("button", {
        name: "Continue to pickup information",
      });

      // Step 2: weight is required, positive and within the maximum.
      await continueToPickup.click();
      await expect(weightError).toHaveText("Estimated weight is required.");

      await weightInput.fill("0");
      await continueToPickup.click();
      await expect(weightError).toHaveText("Estimated weight must be greater than 0 kg.");

      await weightInput.fill("20000");
      await continueToPickup.click();
      await expect(weightError).toHaveText("Estimated weight must be 10000 kg or less.");

      await weightInput.fill("3");
      await continueToPickup.click();

      // Step 3: pickup address, area, date and time slot are required.
      await page.getByRole("button", { name: "Review request" }).click();
      await expect(page.locator("#pickup-address-error")).toHaveText(
        "Pickup address is required."
      );
      await expect(page.locator("#pickup-area-error")).toHaveText(
        "Select an active service area."
      );
      await expect(page.locator("#pickup-date-error")).toHaveText(
        "Preferred pickup date is required."
      );
      await expect(page.locator("#pickup-slot-error")).toHaveText(
        "Select a valid preferred time slot."
      );
      // Still on step 3 (review not reached).
      await expect(page.getByRole("button", { name: "Submit request" })).toHaveCount(0);

      // A past date is rejected.
      await page.locator("#pickup-date").fill(dateOnly(-1));
      await page.getByRole("button", { name: "Review request" }).click();
      await expect(page.locator("#pickup-date-error")).toHaveText(
        "Preferred pickup date cannot be in the past."
      );

      // Valid values reach the review step.
      const address = "House 5, Road 2, E2E Validation Lane";
      await page.locator("#pickup-address").fill(address);
      await page.locator("#pickup-area").selectOption(area._id);
      await page.locator("#pickup-date").fill(dateOnly(2));
      await page.locator("#pickup-slot").selectOption("10-12");
      await page.getByRole("button", { name: "Review request" }).click();

      await expect(page.getByRole("button", { name: "Submit request" })).toBeVisible();
      await expect(page.getByText(address)).toBeVisible();

      // Going back keeps the entered values (no data loss, no premature POST).
      await page.getByRole("button", { name: "Back to pickup information" }).click();
      await expect(page.locator("#pickup-address")).toHaveValue(address);
      await expect(page.locator("#pickup-area")).toHaveValue(area._id);
      await expect(page.locator("#pickup-slot")).toHaveValue("10-12");

      // The wizard did not submit anything by itself.
      const token = await getJwt(page);
      const list = await api("/api/requests", { token });
      expect(list.status).toBe(200);
      expect(list.data.requests).toHaveLength(0);

      expectNoBrowserErrors(errors);
    } finally {
      await context.close();
    }
  });

  test("backend rejects invalid requests, workflow actions and payment calls", async () => {
    const categoriesResponse = await api("/api/categories");
    expect(categoriesResponse.status).toBe(200);
    const category = categoriesResponse.data.categories[0];
    expect(category).toBeTruthy();
    const areasResponse = await api("/api/areas");
    expect(areasResponse.status).toBe(200);
    const area = areasResponse.data.areas[0];
    expect(area).toBeTruthy();

    const customer = {
      name: testName("API Validation Customer"),
      email: testEmail("api-validation-customer"),
      phone: "01700003513",
      password: TEST_PASSWORD,
    };
    const operator = {
      name: testName("API Validation Operator"),
      email: testEmail("api-validation-operator"),
      phone: "01700003514",
      password: "E2eOperatorPass1!",
    };
    await signUpViaApi(customer);
    const customerSession = await signInViaApi(customer);
    const customerToken = customerSession.token;
    const customerCookie = customerSession.cookie;
    const admin = adminCredentials();
    const adminSession = await signInViaApi(admin);
    const adminToken = adminSession.token;
    await createOperatorViaApi(adminSession.cookie, operator);
    const operatorToken = (await signInViaApi(operator)).token;

    const operators = await api(
      `/api/admin/operators?search=${encodeURIComponent(operator.email)}`,
      { token: adminToken }
    );
    expect(operators.status).toBe(200);
    const createdOperator = operators.data.operators.find((item) => item.email === operator.email);
    expect(createdOperator).toBeTruthy();

    // ---------- Operator creation validation (Better Auth admin endpoint) ----------
    async function adminCreateUser(cookie, body) {
      const response = await fetch(`${BASE_URL}/api/auth/admin/create-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_URL,
          ...(cookie ? { Cookie: cookie } : {}),
        },
        body: JSON.stringify(body),
      });
      return { status: response.status, data: await response.json().catch(() => null) };
    }
    const operatorDraft = {
      name: testName("Operator Draft"),
      email: testEmail("operator-draft"),
      phone: "01700003518",
      password: "E2eOperatorPass1!",
      role: "operator",
      data: { phone: "01700003518" },
    };

    // Only an Admin session can create an Operator account.
    const createUserAnonymous = await adminCreateUser("", operatorDraft);
    expect(createUserAnonymous.status).toBe(401);
    const createUserAsCustomer = await adminCreateUser(customerCookie, operatorDraft);
    expect(createUserAsCustomer.status).toBe(403);

    // Missing or malformed fields are rejected and create no account.
    const createUserMissing = await adminCreateUser(adminSession.cookie, { role: "operator" });
    expect(createUserMissing.status).toBe(400);
    expect(createUserMissing.data?.code).toBe("VALIDATION_ERROR");
    expect(createUserMissing.data?.message).toMatch(/email/i);

    const createUserBadEmail = await adminCreateUser(adminSession.cookie, {
      ...operatorDraft,
      email: "not-an-email",
    });
    expect(createUserBadEmail.status).toBe(400);
    expect(createUserBadEmail.data?.code).toBe("INVALID_EMAIL");
    expect(createUserBadEmail.data?.message).toBe("Invalid email");

    const createUserBadRole = await adminCreateUser(adminSession.cookie, {
      ...operatorDraft,
      role: "superuser",
    });
    expect(createUserBadRole.status).toBe(400);
    expect(createUserBadRole.data?.code).toBe("YOU_ARE_NOT_ALLOWED_TO_SET_NON_EXISTENT_VALUE");

    // An existing email cannot be reused for an Operator account.
    const createUserDuplicate = await adminCreateUser(adminSession.cookie, {
      ...operatorDraft,
      email: customer.email,
    });
    expect(createUserDuplicate.status).toBe(400);
    expect(createUserDuplicate.data?.code).toBe("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL");
    expect(createUserDuplicate.data?.message).toMatch(/already exists/i);

    const draftLookup = await api(
      `/api/admin/operators?search=${encodeURIComponent(operatorDraft.email)}`,
      { token: adminToken }
    );
    expect(draftLookup.status).toBe(200);
    expect(draftLookup.data.operators, "Rejected create-user calls made no account").toHaveLength(0);

    // ---------- Request creation validation (POST /api/requests) ----------
    const validRequest = {
      categories: [{ categoryId: category._id, estimatedWeight: 2 }],
      areaId: area._id,
      pickupAddress: "House 12, Road 4, E2E Validation Area",
      preferredDate: dateOnly(2),
      preferredTimeSlot: "10-12",
      instructions: "E2E validation request",
    };

    const invalidRequests = [
      {
        label: "empty body",
        body: {},
        field: "categories",
        message: "Select at least one waste category.",
      },
      {
        label: "no categories",
        body: { ...validRequest, categories: [] },
        field: "categories",
        message: "Select at least one waste category.",
      },
      {
        label: "malformed category id",
        body: { ...validRequest, categories: [{ categoryId: "not-an-id", estimatedWeight: 2 }] },
        field: "categories",
        message: "One or more selected categories are invalid.",
      },
      {
        label: "duplicate category",
        body: {
          ...validRequest,
          categories: [
            { categoryId: category._id, estimatedWeight: 2 },
            { categoryId: category._id, estimatedWeight: 1 },
          ],
        },
        field: "categories",
        message: "Each waste category can only be selected once.",
      },
      {
        label: "zero weight",
        body: { ...validRequest, categories: [{ categoryId: category._id, estimatedWeight: 0 }] },
        field: "categories",
        message: "Estimated weight must be greater than 0 kg for every selected category.",
      },
      {
        label: "negative weight",
        body: { ...validRequest, categories: [{ categoryId: category._id, estimatedWeight: -3 }] },
        field: "categories",
        message: "Estimated weight must be greater than 0 kg for every selected category.",
      },
      {
        label: "non-numeric weight",
        body: {
          ...validRequest,
          categories: [{ categoryId: category._id, estimatedWeight: "heavy" }],
        },
        field: "categories",
        message: "Estimated weight must be greater than 0 kg for every selected category.",
      },
      {
        label: "too large weight",
        body: { ...validRequest, categories: [{ categoryId: category._id, estimatedWeight: 10001 }] },
        field: "categories",
        message: "Estimated weight must be 10000 kg or less for every selected category.",
      },
      {
        label: "unavailable category",
        body: {
          ...validRequest,
          categories: [{ categoryId: "000000000000000000000000", estimatedWeight: 2 }],
        },
        field: "categories",
        message: "One or more selected categories are unavailable or inactive.",
      },
      {
        label: "missing area",
        body: { ...validRequest, areaId: "" },
        field: "areaId",
        message: "Select an active service area.",
      },
      {
        label: "inactive/missing area",
        body: { ...validRequest, areaId: "000000000000000000000000" },
        field: "areaId",
        message: "Select an active service area.",
      },
      {
        label: "empty pickup address",
        body: { ...validRequest, pickupAddress: "   " },
        field: "pickupAddress",
        message: "Pickup address is required.",
      },
      {
        label: "pickup address too long",
        body: { ...validRequest, pickupAddress: "x".repeat(301) },
        field: "pickupAddress",
        message: "Pickup address must be 300 characters or less.",
      },
      {
        label: "past preferred date",
        body: { ...validRequest, preferredDate: dateOnly(-1) },
        field: "preferredDate",
        message: "Preferred pickup date cannot be in the past.",
      },
      {
        label: "invalid preferred date",
        body: { ...validRequest, preferredDate: "2026-02-30" },
        field: "preferredDate",
        message: "Choose a valid preferred pickup date.",
      },
      {
        label: "invalid time slot",
        body: { ...validRequest, preferredTimeSlot: "09-11" },
        field: "preferredTimeSlot",
        message: "Select a valid preferred time slot.",
      },
      {
        label: "instructions too long",
        body: { ...validRequest, instructions: "x".repeat(501) },
        field: "instructions",
        message: "Additional instructions must be 500 characters or less.",
      },
    ];

    for (const testCase of invalidRequests) {
      const response = await api("/api/requests", {
        method: "POST",
        token: customerToken,
        body: testCase.body,
      });
      expect(response.status, testCase.label).toBe(400);
      expect(response.data?.success, testCase.label).toBe(false);
      expect(response.data?.errors?.[testCase.field], testCase.label).toBe(testCase.message);
    }

    // No invalid attempt created a request.
    const emptyList = await api("/api/requests", { token: customerToken });
    expect(emptyList.data.requests).toHaveLength(0);

    // Create three valid requests: A (approve -> schedule -> collect), B
    // (reject), C (customer cancel).
    async function createRequest(label) {
      const response = await api("/api/requests", {
        method: "POST",
        token: customerToken,
        body: { ...validRequest, instructions: `E2E validation ${label}` },
      });
      expect(response.status).toBe(201);
      return response.data.request;
    }
    const requestA = await createRequest("A");
    const requestB = await createRequest("B");
    const requestC = await createRequest("C");

    // ---------- Customer cancel rules ----------
    const cancelOnce = await api(`/api/requests/${requestC._id}/cancel`, {
      method: "PATCH",
      token: customerToken,
    });
    expect(cancelOnce.status).toBe(200);
    let details = await api(`/api/requests/${requestC._id}`, { token: customerToken });
    expect(details.data.request.status).toBe("CANCELLED");
    const cancelTwice = await api(`/api/requests/${requestC._id}/cancel`, {
      method: "PATCH",
      token: customerToken,
    });
    expect(cancelTwice.status).toBe(409);

    // ---------- Profile validation ----------
    const badProfile = await api("/api/profile", {
      method: "PATCH",
      token: customerToken,
      body: { name: "A", phone: "12" },
    });
    expect(badProfile.status).toBe(400);
    expect(badProfile.data?.success).toBe(false);
    expect(badProfile.data?.errors?.name).toBeTruthy();
    expect(badProfile.data?.errors?.phone).toBeTruthy();

    // ---------- Admin approve / reject validation ----------
    const badApproveId = await api("/api/admin/requests/not-an-id/approve", {
      method: "PATCH",
      token: adminToken,
      body: { operatorId: createdOperator._id },
    });
    expect(badApproveId.status).toBe(400);
    expect(badApproveId.data?.message).toBe("Invalid request id.");

    const approveNoOperator = await api(`/api/admin/requests/${requestA._id}/approve`, {
      method: "PATCH",
      token: adminToken,
      body: {},
    });
    expect(approveNoOperator.status).toBe(400);
    expect(approveNoOperator.data?.errors?.operatorId).toBe("Select an active Operator.");

    const approveUnknownOperator = await api(`/api/admin/requests/${requestA._id}/approve`, {
      method: "PATCH",
      token: adminToken,
      body: { operatorId: "000000000000000000000000" },
    });
    expect(approveUnknownOperator.status).toBe(400);
    expect(approveUnknownOperator.data?.errors?.operatorId).toBe("Select an active Operator.");

    const approveRequestA = await api(`/api/admin/requests/${requestA._id}/approve`, {
      method: "PATCH",
      token: adminToken,
      body: { operatorId: createdOperator._id },
    });
    expect(approveRequestA.status).toBe(200);
    details = await api(`/api/admin/requests/${requestA._id}`, { token: adminToken });
    expect(details.data.request.status).toBe("APPROVED");

    // Rejecting needs a reason, and only REQUESTED requests can be rejected.
    const rejectNoReason = await api(`/api/admin/requests/${requestB._id}/reject`, {
      method: "PATCH",
      token: adminToken,
      body: {},
    });
    expect(rejectNoReason.status).toBe(400);
    expect(rejectNoReason.data?.message).toBe("Please enter a rejection reason.");
    expect(rejectNoReason.data?.errors?.reason).toBe(
      "Rejection reason must be 3 to 500 characters."
    );

    const rejectShortReason = await api(`/api/admin/requests/${requestB._id}/reject`, {
      method: "PATCH",
      token: adminToken,
      body: { reason: "no" },
    });
    expect(rejectShortReason.status).toBe(400);
    expect(rejectShortReason.data?.errors?.reason).toBe(
      "Rejection reason must be 3 to 500 characters."
    );

    const rejectRequestB = await api(`/api/admin/requests/${requestB._id}/reject`, {
      method: "PATCH",
      token: adminToken,
      body: { reason: "E2E validation: not suitable for pickup" },
    });
    expect(rejectRequestB.status).toBe(200);
    details = await api(`/api/admin/requests/${requestB._id}`, { token: adminToken });
    expect(details.data.request.status).toBe("REJECTED");

    const approveRejected = await api(`/api/admin/requests/${requestB._id}/approve`, {
      method: "PATCH",
      token: adminToken,
      body: { operatorId: createdOperator._id },
    });
    expect(approveRejected.status).toBe(409);

    // ---------- Operator schedule validation ----------
    const scheduleBadDate = await api(`/api/operator/requests/${requestA._id}/schedule`, {
      method: "PATCH",
      token: operatorToken,
      body: { scheduledDate: "not-a-date", scheduledTimeSlot: "10-12" },
    });
    expect(scheduleBadDate.status).toBe(400);
    expect(scheduleBadDate.data?.errors?.scheduledDate).toBe(
      "Select a valid confirmed pickup date."
    );

    const schedulePast = await api(`/api/operator/requests/${requestA._id}/schedule`, {
      method: "PATCH",
      token: operatorToken,
      body: { scheduledDate: dateOnly(-1), scheduledTimeSlot: "10-12" },
    });
    expect(schedulePast.status).toBe(400);
    expect(schedulePast.data?.errors?.scheduledDate).toBe(
      "Confirmed pickup date cannot be in the past."
    );

    const scheduleBadSlot = await api(`/api/operator/requests/${requestA._id}/schedule`, {
      method: "PATCH",
      token: operatorToken,
      body: { scheduledDate: dateOnly(2), scheduledTimeSlot: "09-11" },
    });
    expect(scheduleBadSlot.status).toBe(400);
    expect(scheduleBadSlot.data?.errors?.scheduledTimeSlot).toBe(
      "Select an approved pickup time slot."
    );

    // Confirm fee before collection is not allowed.
    const feeBeforeCollect = await api(`/api/operator/requests/${requestA._id}/confirm-fee`, {
      method: "PATCH",
      token: operatorToken,
      body: {},
    });
    expect(feeBeforeCollect.status).toBe(409);

    const scheduleValid = await api(`/api/operator/requests/${requestA._id}/schedule`, {
      method: "PATCH",
      token: operatorToken,
      body: { scheduledDate: dateOnly(2), scheduledTimeSlot: "12-14" },
    });
    expect(scheduleValid.status).toBe(200);
    details = await api(`/api/requests/${requestA._id}`, { token: customerToken });
    expect(details.data.request.status).toBe("SCHEDULED");

    // ---------- Operator collect validation ----------
    const collectEmpty = await api(`/api/operator/requests/${requestA._id}/collect`, {
      method: "PATCH",
      token: operatorToken,
      body: {},
    });
    expect(collectEmpty.status).toBe(400);
    expect(collectEmpty.data?.errors?.collectionDate).toBe("Select a valid collection date.");
    expect(collectEmpty.data?.errors?.categories).toBe(
      "Actual weights are required for every selected category."
    );

    const collectZeroWeight = await api(`/api/operator/requests/${requestA._id}/collect`, {
      method: "PATCH",
      token: operatorToken,
      body: {
        collectionDate: dateOnly(0),
        categories: [{ categoryId: category._id, actualWeight: 0 }],
      },
    });
    expect(collectZeroWeight.status).toBe(400);
    expect(collectZeroWeight.data?.errors?.categories).toBeTruthy();

    const collectWrongCategory = await api(`/api/operator/requests/${requestA._id}/collect`, {
      method: "PATCH",
      token: operatorToken,
      body: {
        collectionDate: dateOnly(0),
        categories: [{ categoryId: "000000000000000000000000", actualWeight: 2 }],
      },
    });
    expect(collectWrongCategory.status).toBe(400);
    expect(collectWrongCategory.data?.errors?.categories).toBe(
      "One or more categories do not belong to this request."
    );

    const collectNotesWrongType = await api(`/api/operator/requests/${requestA._id}/collect`, {
      method: "PATCH",
      token: operatorToken,
      body: {
        collectionDate: dateOnly(0),
        categories: [{ categoryId: category._id, actualWeight: 2 }],
        collectionNotes: 123,
      },
    });
    expect(collectNotesWrongType.status).toBe(400);
    expect(collectNotesWrongType.data?.errors?.collectionNotes).toBe(
      "Collection notes must be text."
    );

    // Valid collection, then final fee (and no double confirm).
    const collectValid = await api(`/api/operator/requests/${requestA._id}/collect`, {
      method: "PATCH",
      token: operatorToken,
      body: {
        collectionDate: dateOnly(0),
        categories: [{ categoryId: category._id, actualWeight: 2 }],
        collectionNotes: "E2E validation collection notes",
      },
    });
    expect(collectValid.status).toBe(200);
    details = await api(`/api/requests/${requestA._id}`, { token: customerToken });
    expect(details.data.request.status).toBe("COLLECTED");

    const confirmFee = await api(`/api/operator/requests/${requestA._id}/confirm-fee`, {
      method: "PATCH",
      token: operatorToken,
      body: {},
    });
    expect(confirmFee.status).toBe(200);
    details = await api(`/api/requests/${requestA._id}`, { token: customerToken });
    expect(details.data.request.status).toBe("AWAITING_PAYMENT");
    expect(details.data.request.finalFee).toBeCloseTo(category.pricePerKg * 2, 2);

    const confirmFeeAgain = await api(`/api/operator/requests/${requestA._id}/confirm-fee`, {
      method: "PATCH",
      token: operatorToken,
      body: {},
    });
    expect(confirmFeeAgain.status).toBe(409);

    // ---------- Recycling records are rejected until the request is PAID ----------
    const recycleBeforePaid = await api(`/api/operator/requests/${requestA._id}/recycling`, {
      method: "PATCH",
      token: operatorToken,
      body: { categoryId: category._id, recyclableWeight: 1, nonRecyclableWeight: 1 },
    });
    expect(recycleBeforePaid.status).toBe(409);
    expect(recycleBeforePaid.data?.message).toBe(
      "Recycling can only be recorded after payment is completed."
    );

    const completeBeforePaid = await api(`/api/operator/requests/${requestA._id}/complete`, {
      method: "PATCH",
      token: operatorToken,
      body: {},
    });
    expect(completeBeforePaid.status).toBe(409);
    expect(completeBeforePaid.data?.message).toBe(
      "The request must be PAID before recycling can be completed."
    );

    // ---------- Payment endpoint validation (no Stripe calls needed) ----------
    const checkoutNoBody = await api("/api/payments/checkout", {
      method: "POST",
      token: customerToken,
      body: {},
    });
    expect(checkoutNoBody.status).toBe(400);
    expect(checkoutNoBody.data?.message).toBe("Invalid request id.");

    const checkoutBadId = await api("/api/payments/checkout", {
      method: "POST",
      token: customerToken,
      body: { requestId: "not-an-id" },
    });
    expect(checkoutBadId.status).toBe(400);
    expect(checkoutBadId.data?.message).toBe("Invalid request id.");

    const checkoutNotPayable = await api("/api/payments/checkout", {
      method: "POST",
      token: customerToken,
      body: { requestId: requestC._id },
    });
    expect(checkoutNotPayable.status).toBe(409);
    expect(checkoutNotPayable.data?.message).toBe(
      "Payment is available only when the request is awaiting payment."
    );

    const verifyNoSession = await api("/api/payments/verify", {
      method: "POST",
      token: customerToken,
      body: {},
    });
    expect(verifyNoSession.status).toBe(400);
    expect(verifyNoSession.data?.message).toBe("Payment session id is required.");

    const verifyUnknownSession = await api("/api/payments/verify", {
      method: "POST",
      token: customerToken,
      body: { sessionId: "cs_test_not_a_real_session" },
    });
    expect(verifyUnknownSession.status).toBe(404);
    expect(verifyUnknownSession.data?.message).toBe("Payment not found.");

    const cancelNoSession = await api("/api/payments/cancel", {
      method: "POST",
      token: customerToken,
      body: {},
    });
    expect(cancelNoSession.status).toBe(400);
    expect(cancelNoSession.data?.message).toBe("Payment session id is required.");

    const cancelUnknownSession = await api("/api/payments/cancel", {
      method: "POST",
      token: customerToken,
      body: { sessionId: "cs_test_not_a_real_session" },
    });
    expect(cancelUnknownSession.status).toBe(404);
    expect(cancelUnknownSession.data?.message).toBe("Payment not found.");

    // ---------- Admin category / area / operator validation ----------
    const categoryNoImage = await api("/api/admin/categories", {
      method: "POST",
      token: adminToken,
      body: {},
    });
    expect(categoryNoImage.status).toBe(400);
    expect(categoryNoImage.data?.success).toBe(false);

    const categoryBadPrice = await api(`/api/admin/categories/${category._id}`, {
      method: "PATCH",
      token: adminToken,
      body: { pricePerKg: -5 },
    });
    expect(categoryBadPrice.status).toBe(400);
    expect(categoryBadPrice.data?.errors?.pricePerKg).toBe("Price per kg cannot be negative.");

    const categoryBadName = await api(`/api/admin/categories/${category._id}`, {
      method: "PATCH",
      token: adminToken,
      body: { name: "   " },
    });
    expect(categoryBadName.status).toBe(400);
    expect(categoryBadName.data?.errors?.name).toBe("Category name is required.");

    const categoryBadId = await api("/api/admin/categories/not-an-id", {
      method: "PATCH",
      token: adminToken,
      body: { name: "Something" },
    });
    expect(categoryBadId.status).toBe(400);
    expect(categoryBadId.data?.message).toBe("Invalid category id.");

    const areaEmpty = await api("/api/admin/areas", {
      method: "POST",
      token: adminToken,
      body: {},
    });
    expect(areaEmpty.status).toBe(400);
    expect(areaEmpty.data?.errors?.name).toBe("Area name is required.");
    expect(areaEmpty.data?.errors?.city).toBe("City or district is required.");
    expect(areaEmpty.data?.errors?.description).toBe("Short description is required.");

    const areaBadName = await api(`/api/admin/areas/${area._id}`, {
      method: "PATCH",
      token: adminToken,
      body: { name: "" },
    });
    expect(areaBadName.status).toBe(400);
    expect(areaBadName.data?.errors?.name).toBe("Area name is required.");

    const operatorNoChanges = await api(`/api/admin/operators/${createdOperator._id}`, {
      method: "PATCH",
      token: adminToken,
      body: {},
    });
    expect(operatorNoChanges.status).toBe(400);
    expect(operatorNoChanges.data?.message).toBe("No changes were provided.");

    const operatorBadEmail = await api(`/api/admin/operators/${createdOperator._id}`, {
      method: "PATCH",
      token: adminToken,
      body: { email: "not-an-email" },
    });
    expect(operatorBadEmail.status).toBe(400);
    expect(operatorBadEmail.data?.errors?.email).toBe("Enter a valid email address.");

    const operatorBadPhone = await api(`/api/admin/operators/${createdOperator._id}`, {
      method: "PATCH",
      token: adminToken,
      body: { phone: "abc" },
    });
    expect(operatorBadPhone.status).toBe(400);
    expect(operatorBadPhone.data?.errors?.phone).toBeTruthy();

    const operatorBadId = await api("/api/admin/operators/not-an-id", {
      method: "PATCH",
      token: adminToken,
      body: { active: false },
    });
    expect(operatorBadId.status).toBe(400);
    expect(operatorBadId.data?.message).toBe("Invalid operator id.");

    // Existing category/area/operator data was not changed by rejected calls.
    const activeCategories = await api("/api/categories");
    const unchangedCategory = activeCategories.data.categories.find(
      (item) => item._id === category._id
    );
    expect(unchangedCategory.name).toBe(category.name);
    expect(unchangedCategory.pricePerKg).toBe(category.pricePerKg);
    const unchangedOperator = (
      await api(`/api/admin/operators?search=${encodeURIComponent(operator.email)}`, {
        token: adminToken,
      })
    ).data.operators.find((item) => item._id === createdOperator._id);
    expect(unchangedOperator.active).toBe(true);
    expect(unchangedOperator.email).toBe(operator.email);
  });
});
