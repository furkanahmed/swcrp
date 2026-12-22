// Creates the temporary Admin account used by the E2E run (unless the shell
// provides E2E_ADMIN_EMAIL + E2E_ADMIN_PASSWORD for an existing admin).

const path = require("node:path");
const { MongoClient } = require("mongodb");
const {
  API_URL,
  BASE_URL,
  TEST_PASSWORD,
  adminCredentials,
  wait,
} = require("./helpers");

async function waitForServer(url, label) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Server is not ready yet; try again shortly.
    }
    await wait(1_000);
  }
  throw new Error(`${label} is not running at ${url}. Start it before running npm run test:e2e.`);
}

async function createTempAdmin() {
  const { email, password } = adminCredentials();

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({
        name: "E2E Admin",
        email,
        password,
        phone: "01700003500",
      }),
    });
    if (response.status === 429) {
      await wait(11_000);
      continue;
    }
    // 422 means the account already exists from an interrupted earlier run.
    if (response.ok || response.status === 422) break;
    const data = await response.json().catch(() => null);
    throw new Error(`Temp admin sign-up failed (${response.status}): ${JSON.stringify(data)}`);
  }

  // Public sign-up only creates Customers, so promote the temp account to Admin
  // directly in the test database (same approach as the seed/earlier fixtures).
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  try {
    const result = await client
      .db()
      .collection("user")
      .updateOne({ email }, { $set: { role: "admin", active: true } });
    if (result.matchedCount !== 1) {
      throw new Error(`Temp admin ${email} was not found in MongoDB. Check MONGODB_URI.`);
    }
  } finally {
    await client.close();
  }
}

module.exports = async function globalSetup() {
  await waitForServer(`${BASE_URL}/`, "Frontend");
  await waitForServer(`${API_URL}/`, "Backend");

  if (!process.env.MONGODB_URI) {
    try {
      process.loadEnvFile(path.join(__dirname, "..", ".env.local"));
    } catch {
      // .env.local is optional when MONGODB_URI is exported in the shell.
    }
  }

  const admin = adminCredentials();
  if (admin.temporary) {
    await createTempAdmin();
    console.log(`[e2e] Temporary admin ready: ${admin.email}`);
  } else {
    console.log(`[e2e] Using existing admin: ${admin.email}`);
  }
};
