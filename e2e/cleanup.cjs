// Deletes every record created by the E2E tests (users whose email starts with
// "e2e.t35.", their sessions/accounts, requests, payments, recycling records
// and notifications). Real data is never touched.

const path = require("node:path");

function loadEnv() {
  if (!process.env.MONGODB_URI) {
    try {
      process.loadEnvFile(path.join(__dirname, "..", ".env.local"));
    } catch {
      // .env.local is optional when MONGODB_URI is already exported.
    }
  }
}

async function cleanupE2EData(uri) {
  loadEnv();
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI is required to clean up E2E data.");

  const { MongoClient } = require("mongodb");
  const client = new MongoClient(mongoUri);
  await client.connect();

  try {
    const db = client.db();
    const users = await db
      .collection("user")
      .find({ email: { $regex: "^e2e\\.t35\\." } })
      .project({ _id: 1 })
      .toArray();
    const userIds = users.flatMap((user) => [user._id, String(user._id)]);

    const requests = await db
      .collection("collectionrequests")
      .find({ customer: { $in: userIds } })
      .project({ _id: 1 })
      .toArray();
    const requestIds = requests.flatMap((request) => [request._id, String(request._id)]);

    const result = {};
    result.payments = (
      await db
        .collection("payments")
        .deleteMany({
          $or: [{ request: { $in: requestIds } }, { customer: { $in: userIds } }],
        })
    ).deletedCount;
    result.recyclingRecords = (
      await db
        .collection("recyclingrecords")
        .deleteMany({
          $or: [{ request: { $in: requestIds } }, { operator: { $in: userIds } }],
        })
    ).deletedCount;
    result.requests = (
      await db
        .collection("collectionrequests")
        .deleteMany({ _id: { $in: requests.map((request) => request._id) } })
    ).deletedCount;
    result.notifications = (
      await db
        .collection("notifications")
        .deleteMany({
          $or: [{ user: { $in: userIds } }, { request: { $in: requestIds } }],
        })
    ).deletedCount;
    result.sessions = (
      await db.collection("session").deleteMany({ userId: { $in: userIds } })
    ).deletedCount;
    result.accounts = (
      await db.collection("account").deleteMany({ userId: { $in: userIds } })
    ).deletedCount;
    result.users = (
      await db
        .collection("user")
        .deleteMany({ _id: { $in: users.map((user) => user._id) } })
    ).deletedCount;

    return result;
  } finally {
    await client.close();
  }
}

if (require.main === module) {
  cleanupE2EData()
    .then((result) => console.log("E2E cleanup:", JSON.stringify(result)))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { cleanupE2EData };
