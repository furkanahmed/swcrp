// Removes the temporary E2E data after the run (set E2E_KEEP_DATA=1 to keep it).

const { cleanupE2EData } = require("./cleanup.cjs");

module.exports = async function globalTeardown() {
  if (process.env.E2E_KEEP_DATA === "1") {
    console.log("[e2e] E2E_KEEP_DATA=1 set, skipping cleanup.");
    return;
  }
  const result = await cleanupE2EData();
  console.log("[e2e] Cleanup:", JSON.stringify(result));
};
