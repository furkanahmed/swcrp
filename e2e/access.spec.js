// Role-based access rules: page redirects for anonymous/logged-in users and
// backend authentication, role and ownership checks on the Express API.

const { test, expect } = require("@playwright/test");
const {
  adminCredentials,
  api,
  createOperatorViaApi,
  dateOnly,
  expectNoBrowserErrors,
  newSignedInContext,
  signInViaApi,
  signUpViaApi,
  testEmail,
  testName,
  TEST_PASSWORD,
  watchConsoleErrors,
} = require("./helpers");

const PROTECTED_PATHS = [
  "/dashboard",
  "/dashboard/requests",
  "/dashboard/request-pickup",
  "/dashboard/payments",
  "/dashboard/profile",
  "/operator/dashboard",
  "/operator/requests",
  "/operator/recycling",
  "/operator/profile",
  "/admin/dashboard",
  "/admin/requests",
  "/admin/operators",
  "/admin/categories",
  "/admin/areas",
];

const PUBLIC_PATHS = ["/", "/login", "/register", "/access-denied"];

test.describe("role-based access and authorization", () => {
  const customerA = {
    name: testName("Access Customer A"),
    email: testEmail("access-customer-a"),
    phone: "01700003505",
    password: TEST_PASSWORD,
  };
  const customerB = {
    name: testName("Access Customer B"),
    email: testEmail("access-customer-b"),
    phone: "01700003507",
    password: TEST_PASSWORD,
  };
  const operator = {
    name: testName("Access Operator"),
    email: testEmail("access-operator"),
    phone: "01700003506",
    password: "E2eOperatorPass1!",
  };

  test("anonymous visitors are sent to login and public pages load", async ({ page }) => {
    const errors = watchConsoleErrors(page);

    for (const path of PROTECTED_PATHS) {
      await page.goto(path);
      await expect(page, `GET ${path} must require login`).toHaveURL(/\/login$/);
      await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
    }

    for (const path of PUBLIC_PATHS) {
      const response = await page.goto(path);
      expect(response?.status(), `GET ${path} should be public`).toBe(200);
    }

    expectNoBrowserErrors(errors);
  });

  test("each role is redirected away from other roles' pages", async ({ browser }) => {
    await signUpViaApi(customerA);
    await signUpViaApi(customerB);
    const admin = adminCredentials();
    const adminSession = await signInViaApi(admin);
    await createOperatorViaApi(adminSession.cookie, operator);

    const customerContext = await newSignedInContext(browser, customerA);
    const operatorContext = await newSignedInContext(browser, operator);
    const adminContext = await newSignedInContext(browser, admin);

    const customerPage = await customerContext.newPage();
    const operatorPage = await operatorContext.newPage();
    const adminPage = await adminContext.newPage();

    const customerErrors = watchConsoleErrors(customerPage);
    const operatorErrors = watchConsoleErrors(operatorPage);
    const adminErrors = watchConsoleErrors(adminPage);

    try {
      // Customer: only /dashboard is allowed.
      await customerPage.goto("/dashboard");
      await expect(customerPage).toHaveURL(/\/dashboard$/);
      for (const path of ["/operator/dashboard", "/operator/requests", "/admin/dashboard", "/admin/requests"]) {
        await customerPage.goto(path);
        await expect(customerPage, `Customer must not open ${path}`).toHaveURL(/\/dashboard$/);
      }
      // Signed-in users do not see login/register again.
      await customerPage.goto("/login");
      await expect(customerPage).toHaveURL(/\/dashboard$/);

      // Operator: only /operator is allowed.
      await operatorPage.goto("/operator/dashboard");
      await expect(operatorPage).toHaveURL(/\/operator\/dashboard$/);
      for (const path of ["/dashboard", "/dashboard/requests", "/admin/dashboard", "/admin/operators"]) {
        await operatorPage.goto(path);
        await expect(operatorPage, `Operator must not open ${path}`).toHaveURL(/\/operator\/dashboard$/);
      }
      await operatorPage.goto("/register");
      await expect(operatorPage).toHaveURL(/\/operator\/dashboard$/);

      // Admin: only /admin is allowed.
      await adminPage.goto("/admin/dashboard");
      await expect(adminPage).toHaveURL(/\/admin\/dashboard$/);
      for (const path of ["/dashboard", "/dashboard/payments", "/operator/dashboard", "/operator/recycling"]) {
        await adminPage.goto(path);
        await expect(adminPage, `Admin must not open ${path}`).toHaveURL(/\/admin\/dashboard$/);
      }
      await adminPage.goto("/login");
      await expect(adminPage).toHaveURL(/\/admin\/dashboard$/);

      expectNoBrowserErrors([
        ...customerErrors.map((error) => `[customer] ${error}`),
        ...operatorErrors.map((error) => `[operator] ${error}`),
        ...adminErrors.map((error) => `[admin] ${error}`),
      ]);
    } finally {
      await customerContext.close();
      await operatorContext.close();
      await adminContext.close();
    }
  });

  test("API rejects missing tokens, wrong roles, cross-user access and role escalation", async () => {
    // Test 2 already created the shared accounts above, so this API test uses
    // its own set of temporary users in the same run.
    const apiCustomerA = {
      ...customerA,
      name: testName("Access API Customer A"),
      email: testEmail("access-api-customer-a"),
      phone: "01700003515",
    };
    const apiCustomerB = {
      ...customerB,
      name: testName("Access API Customer B"),
      email: testEmail("access-api-customer-b"),
      phone: "01700003516",
    };
    const apiOperator = {
      ...operator,
      name: testName("Access API Operator"),
      email: testEmail("access-api-operator"),
      phone: "01700003517",
    };

    await signUpViaApi(apiCustomerA);
    await signUpViaApi(apiCustomerB);
    const customerAToken = (await signInViaApi(apiCustomerA)).token;
    const customerBToken = (await signInViaApi(apiCustomerB)).token;
    const admin = adminCredentials();
    const adminSession = await signInViaApi(admin);
    const adminToken = adminSession.token;
    await createOperatorViaApi(adminSession.cookie, apiOperator);
    const operatorToken = (await signInViaApi(apiOperator)).token;

    const operators = await api(
      `/api/admin/operators?search=${encodeURIComponent(apiOperator.email)}`,
      { token: adminToken }
    );
    expect(operators.status).toBe(200);
    const createdOperator = operators.data.operators.find(
      (item) => item.email === apiOperator.email
    );
    expect(createdOperator).toBeTruthy();

    // 1. No token or a fake token -> 401.
    for (const path of [
      "/api/requests",
      "/api/admin/requests",
      "/api/operator/requests",
      "/api/operator/recycling",
      "/api/payments",
      "/api/notifications",
      "/api/profile",
    ]) {
      expect((await api(path)).status, `GET ${path} without token`).toBe(401);
      expect(
        (await api(path, { token: "not.a.real.jwt" })).status,
        `GET ${path} with fake token`
      ).toBe(401);
    }
    expect((await api("/api/requests", { method: "POST", body: {} })).status).toBe(401);

    // 2. Wrong role -> 403.
    const customerOnAdmin = [
      "/api/admin/requests",
      "/api/admin/categories",
      "/api/admin/areas",
      "/api/admin/operators",
      "/api/operator/requests",
      "/api/operator/recycling",
    ];
    for (const path of customerOnAdmin) {
      expect(
        (await api(path, { token: customerAToken })).status,
        `Customer GET ${path}`
      ).toBe(403);
    }
    expect(
      (
        await api("/api/admin/categories", {
          method: "POST",
          token: customerAToken,
          body: { name: "Hack", pricePerKg: 1 },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await api("/api/admin/requests/000000000000000000000000/approve", {
          method: "PATCH",
          token: customerAToken,
          body: {},
        })
      ).status
    ).toBe(403);
    expect(
      (
        await api("/api/payments/checkout", {
          method: "POST",
          token: adminToken,
          body: { requestId: "000000000000000000000000" },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await api("/api/payments/checkout", {
          method: "POST",
          token: operatorToken,
          body: { requestId: "000000000000000000000000" },
        })
      ).status
    ).toBe(403);
    for (const path of ["/api/requests", "/api/payments"]) {
      expect((await api(path, { token: adminToken })).status, `Admin GET ${path}`).toBe(403);
    }
    expect((await api("/api/requests", { token: operatorToken })).status).toBe(403);
    expect((await api("/api/payments", { token: operatorToken })).status).toBe(403);

    // 3. Ownership: Customer A creates a request; Customer B cannot see it.
    const categories = (await api("/api/categories")).data.categories;
    const area = (await api("/api/areas")).data.areas[0];
    expect(categories.length).toBeGreaterThan(0);
    expect(area).toBeTruthy();

    const created = await api("/api/requests", {
      method: "POST",
      token: customerAToken,
      body: {
        categories: [{ categoryId: categories[0]._id, estimatedWeight: 1 }],
        areaId: area._id,
        pickupAddress: "House 1, Road 1, E2E Access Lane",
        preferredDate: dateOnly(2),
        preferredTimeSlot: "08-10",
      },
    });
    expect(created.status).toBe(201);
    const requestId = created.data.request._id;

    expect((await api(`/api/requests/${requestId}`, { token: customerAToken })).status).toBe(200);

    const otherRead = await api(`/api/requests/${requestId}`, { token: customerBToken });
    expect(otherRead.status).toBe(404);
    const otherCancel = await api(`/api/requests/${requestId}/cancel`, {
      method: "PATCH",
      token: customerBToken,
    });
    expect(otherCancel.status).toBe(404);

    const otherList = await api("/api/requests?limit=50", { token: customerBToken });
    expect(otherList.status).toBe(200);
    expect(
      otherList.data.requests.some((request) => request._id === requestId),
      "Customer B must not see Customer A's request"
    ).toBe(false);

    // 4. Operator only sees assigned requests -> 404 for an unassigned one.
    const otherOperatorRead = await api(`/api/operator/requests/${requestId}`, {
      token: operatorToken,
    });
    expect(otherOperatorRead.status).toBe(404);
    const otherOperatorCollect = await api(`/api/operator/requests/${requestId}/collect`, {
      method: "PATCH",
      token: operatorToken,
      body: {
        collectionDate: dateOnly(0),
        categories: [{ categoryId: categories[0]._id, actualWeight: 1 }],
      },
    });
    expect(otherOperatorCollect.status).toBe(404);
    // Schedule is an atomic "APPROVED + assigned to me" update, so an
    // unassigned request is rejected with 409 and stays untouched.
    const otherOperatorSchedule = await api(`/api/operator/requests/${requestId}/schedule`, {
      method: "PATCH",
      token: operatorToken,
      body: { scheduledDate: dateOnly(2), scheduledTimeSlot: "10-12" },
    });
    expect(otherOperatorSchedule.status).toBe(409);
    expect(otherOperatorSchedule.data?.message).toMatch(/APPROVED and assigned to you/i);
    const unchanged = await api(`/api/requests/${requestId}`, { token: customerAToken });
    expect(unchanged.data.request.status).toBe("REQUESTED");
    expect(unchanged.data.request.assignedOperator ?? null).toBeNull();
    expect((await api(`/api/admin/requests/${requestId}`, { token: adminToken })).status).toBe(200);

    // 5. Profile update can never change the role (privilege escalation blocked).
    const profileAttempt = await api("/api/profile", {
      method: "PATCH",
      token: customerAToken,
      body: { name: apiCustomerA.name, phone: apiCustomerA.phone, role: "admin" },
    });
    expect(profileAttempt.status).toBe(200);
    expect(profileAttempt.data.profile.role).toBe("customer");
    expect((await api("/api/admin/requests", { token: customerAToken })).status).toBe(403);
    expect((await api(`/api/requests/${requestId}`, { token: customerAToken })).status).toBe(200);

    // 6. Deactivating an account takes effect immediately for old tokens.
    const deactivated = await api(`/api/admin/operators/${createdOperator._id}`, {
      method: "PATCH",
      token: adminToken,
      body: { active: false },
    });
    expect(deactivated.status).toBe(200);
    expect(deactivated.data.operator.active).toBe(false);
    expect((await api("/api/operator/requests", { token: operatorToken })).status).toBe(401);
  });
});
