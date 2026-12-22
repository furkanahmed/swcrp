// Shared helpers for the Playwright end-to-end tests.

const TEST_PASSWORD = process.env.E2E_TEST_PASSWORD || "E2eTestPass123!";

const BASE_URL = (
  process.env.E2E_BASE_URL ||
  process.env.BETTER_AUTH_URL ||
  "http://localhost:3001"
).replace(/\/$/, "");

const API_URL = (
  process.env.E2E_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

const RUN_ID = process.env.E2E_RUN_ID || "manual";
// Every test user email starts with this prefix. cleanup.cjs deletes exactly
// the records created by these tests (and nothing else).
const EMAIL_PREFIX = `e2e.t35.${RUN_ID}`;

function testEmail(label) {
  return `${EMAIL_PREFIX}.${label}@example.com`;
}

function testName(label) {
  return `E2E ${label} ${RUN_ID}`;
}

// Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to use an existing admin account.
// Otherwise global-setup.js creates a temporary admin for this run only.
function adminCredentials() {
  if (process.env.E2E_ADMIN_EMAIL && process.env.E2E_ADMIN_PASSWORD) {
    return {
      email: process.env.E2E_ADMIN_EMAIL,
      password: process.env.E2E_ADMIN_PASSWORD,
      temporary: false,
    };
  }
  return {
    email: testEmail("admin"),
    password: TEST_PASSWORD,
    temporary: true,
  };
}

function tempAdminEmail() {
  return `${EMAIL_PREFIX}.admin@example.com`;
}

// UTC "YYYY-MM-DD" a number of days from today (safe for date inputs).
function dateOnly(daysFromToday) {
  const date = new Date(Date.now() + daysFromToday * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

// Record browser errors (uncaught exceptions + console.error) for one page.
// Expected 4xx answers from our own API during negative validation tests are
// ignored here because those tests assert the HTTP response separately.
function watchConsoleErrors(page) {
  const errors = [];

  page.on("pageerror", (error) => {
    errors.push(`pageerror: ${error.message}`);
  });

  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    const url = message.location().url || "";
    const expectedApiRejection =
      /^Failed to load resource: the server responded with a status of (400|401|403|404|409|422|429)/.test(
        text
      );
    if (
      expectedApiRejection &&
      (url.startsWith(API_URL) || url.startsWith(`${BASE_URL}/api/auth`))
    ) {
      return;
    }
    errors.push(`console.error: ${text} [${url}]`);
  });

  return errors;
}

function expectNoBrowserErrors(errors) {
  if (errors.length > 0) {
    throw new Error(`Unexpected browser errors:\n- ${errors.join("\n- ")}`);
  }
}

// Small JSON fetch helper for backend API checks outside the browser UI.
async function api(pathname, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_URL}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

// Read the Better Auth JWT that the frontend sends as "Authorization: Bearer".
async function getJwt(page) {
  const token = await page.evaluate(async () => {
    const response = await fetch("/api/auth/token", { credentials: "include" });
    if (!response.ok) return null;
    const data = await response.json().catch(() => null);
    return data && data.token ? data.token : null;
  });
  if (!token) throw new Error("Could not read the Better Auth JWT from the page.");
  return token;
}

async function wait(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

// Public customer sign-up through Better Auth (creates a customer account only).
// Retries when Better Auth rate-limits a burst of sign-ups.
async function signUpViaApi({ name, email, phone, password = TEST_PASSWORD }) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({ name, email, phone, password }),
    });
    if (response.status === 429) {
      await wait(11_000);
      continue;
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(`Sign up failed (${response.status}): ${JSON.stringify(data)}`);
    }
    return data;
  }
  throw new Error("Sign up kept getting rate limited.");
}

// The visible daisyUI alert box on the login/register pages. (Next.js also
// renders a hidden route-announcer with role="alert", so target ".alert".)
function authAlert(page) {
  return page.locator('.alert[role="alert"]').first();
}

async function submitAuthForm(page, successPath) {
  const urlWait = page.waitForURL((url) => url.pathname === successPath, {
    timeout: 30_000,
  });
  // Avoid an unhandled rejection if the alert wins the race below.
  urlWait.catch(() => {});

  const alert = authAlert(page);
  const outcome = await Promise.race([
    urlWait.then(() => "ok"),
    alert.waitFor({ state: "visible", timeout: 30_000 }).then(() => "alert"),
  ]).catch(() => "timeout");

  if (outcome === "ok") return "ok";

  let alertText = "";
  if (outcome === "alert") {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      alertText = await alert.innerText().catch(() => "");
      if (alertText.trim() || attempt === 9) break;
      await wait(150);
    }
    // The register page shows a success alert just before it redirects.
    if (/success|redirecting|account created/i.test(alertText)) {
      await urlWait.then(
        () => undefined,
        () => undefined
      );
      return "ok";
    }
  }
  return { outcome, alertText };
}

// Sign in through the real login page. Retries when Better Auth rate-limits a
// burst of sign-ins from the same machine.
async function login(page, { email, password }, expectedPath) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.goto("/login");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    const result = await submitAuthForm(page, expectedPath);
    if (result === "ok") return;
    if (result.outcome === "alert" && /too many|rate limit/i.test(result.alertText)) {
      await wait(11_000);
      continue;
    }
    throw new Error(
      `Could not sign in as ${email}: ${result.alertText || result.outcome}`
    );
  }
  throw new Error(`Sign in for ${email} kept getting rate limited.`);
}

// Signs in through Better Auth's API and returns the JWT that Express expects
// in the Authorization header (plus the session cookie for admin endpoints).
async function signInViaApi({ email, password }) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({ email, password }),
    });
    if (response.status === 429) {
      await wait(11_000);
      continue;
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(`Sign in failed for ${email} (${response.status}): ${JSON.stringify(data)}`);
    }
    const cookie = response.headers
      .getSetCookie()
      .map((item) => item.split(";")[0])
      .join("; ");
    const tokenResponse = await fetch(`${BASE_URL}/api/auth/token`, {
      headers: { Cookie: cookie },
    });
    const tokenData = await tokenResponse.json().catch(() => null);
    if (!tokenResponse.ok || !tokenData?.token) {
      throw new Error(`Could not read JWT for ${email} (${tokenResponse.status}).`);
    }
    return { token: tokenData.token, cookie, user: data?.user };
  }
  throw new Error(`Sign in for ${email} kept getting rate limited.`);
}

// Creates an Operator through the same Better Auth admin endpoint the
// "Add operator" admin form uses. Needs the Admin's session cookie.
async function createOperatorViaApi(adminCookie, { name, email, phone, password }) {
  const response = await fetch(`${BASE_URL}/api/auth/admin/create-user`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: BASE_URL,
      Cookie: adminCookie,
    },
    body: JSON.stringify({ name, email, password, role: "operator", data: { phone } }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`Could not create temp operator (${response.status}): ${JSON.stringify(data)}`);
  }
  return data;
}

// Browser context that is already signed in (session cookie stored through the
// context's own request client) so UI tests can start on a protected page.
async function newSignedInContext(browser, { email, password }) {
  const context = await browser.newContext();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await context.request.post(`${BASE_URL}/api/auth/sign-in/email`, {
      headers: { Origin: BASE_URL },
      data: { email, password },
    });
    if (response.status() === 429) {
      await wait(11_000);
      continue;
    }
    if (!response.ok()) {
      throw new Error(
        `Context sign in failed for ${email} (${response.status()}): ${await response.text()}`
      );
    }
    return context;
  }
  await context.close();
  throw new Error(`Context sign in for ${email} kept getting rate limited.`);
}

// Creates a Customer through the real sign-up page. Retries when Better Auth
// rate-limits a burst of sign-ups from the same machine.
async function registerCustomerViaUi(page, { name, email, phone, password = TEST_PASSWORD }) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.goto("/register");
    await page.getByLabel("Full name").fill(name);
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Phone number").fill(phone);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Register as customer" }).click();

    const result = await submitAuthForm(page, "/dashboard");
    if (result === "ok") return;
    if (result.outcome === "alert" && /too many|rate limit/i.test(result.alertText)) {
      await wait(11_000);
      continue;
    }
    throw new Error(
      `Registration for ${email} failed: ${result.alertText || result.outcome}`
    );
  }
  throw new Error(`Registration for ${email} kept getting rate limited.`);
}

module.exports = {
  API_URL,
  BASE_URL,
  EMAIL_PREFIX,
  RUN_ID,
  TEST_PASSWORD,
  adminCredentials,
  api,
  createOperatorViaApi,
  dateOnly,
  expectNoBrowserErrors,
  getJwt,
  login,
  newSignedInContext,
  registerCustomerViaUi,
  signInViaApi,
  signUpViaApi,
  tempAdminEmail,
  testEmail,
  testName,
  wait,
  watchConsoleErrors,
};
