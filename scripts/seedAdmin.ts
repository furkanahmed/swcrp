import { spawnSync } from "node:child_process";

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in frontend/.env.local first.");
  process.exit(1);
}

// Better Auth's own CLI hashes the password and runs database hooks, so the
// seeded admin is compatible with normal email/password sign-in.
const result = spawnSync(
  process.platform === "win32" ? "npx.cmd" : "npx",
  [
    "--yes",
    "auth@latest",
    "create-admin",
    "--email",
    email,
    "--password",
    password,
    "--name",
    process.env.ADMIN_NAME ?? "Admin",
    "--role",
    "admin",
    "--yes",
  ],
  { stdio: "inherit", shell: true }
);

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
