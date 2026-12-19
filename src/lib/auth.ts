import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";
import { admin } from "better-auth/plugins/admin";
import { jwt } from "better-auth/plugins/jwt";
import { nextCookies } from "better-auth/next-js";
import { ac, roles } from "@/lib/auth-permissions";

// Better Auth owns the user/session/account collections in the same MongoDB DB
// as the Express app. The fallback keeps local builds runnable before .env exists.
const client = new MongoClient(
  process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/swcrp"
);

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
      }
    : {};

export const auth = betterAuth({
  appName: "EcoCollect",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  database: mongodbAdapter(client.db()),
  emailAndPassword: { enabled: true },
  socialProviders: google,
  user: {
    additionalFields: {
      // Phone is required by the assignment. Google does not return a phone,
      // so a default keeps Google sign-in working (Better Auth applies the
      // default in the JS layer; MongoDB stores the value normally).
      phone: { type: "string", required: true, defaultValue: "NOT_PROVIDED" },
      // Account active flag used by the Express backend. Users cannot set it
      // themselves (input: false); only Admin management changes it later.
      active: { type: "boolean", required: false, defaultValue: true, input: false },
    },
  },
  plugins: [
    jwt({
      jwt: {
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          role: user.role,
        }),
      },
    }),
    admin({ ac, roles, defaultRole: "customer" }),
    nextCookies(), // must be last: lets server actions set auth cookies
  ],
});
