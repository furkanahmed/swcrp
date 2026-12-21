"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole } from "@/lib/auth-permissions";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);

    try {
      const result = await authClient.signIn.email({ email: email.trim(), password });

      if (result.error) {
        setError(result.error.message ?? "Invalid email or password.");
        return;
      }

      setSuccess("Signed in successfully! Redirecting...");
      router.push(dashboardForRole(result.data?.user.role));
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setBusy(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/auth/callback",
      });
      if (result.error) {
        setError(result.error.message ?? "Google sign-in failed.");
      }
    } catch {
      setError("Google sign-in is not available right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 p-4">
      <div className="card card-border w-full max-w-md bg-base-100 shadow-xl">
        <div className="card-body gap-4">
          <div>
            <h1 className="card-title text-2xl">Welcome back</h1>
            <p className="text-sm text-base-content/70">
              Sign in to manage your waste collection requests.
            </p>
          </div>

          {error && (
            <div role="alert" className="alert alert-error">
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div role="alert" className="alert alert-success">
              <span>{success}</span>
            </div>
          )}

          <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
            <label className="text-sm font-medium" htmlFor="email">
              Email address
            </label>
            <input
              id="email"
              className="input w-full"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />

            <label className="text-sm font-medium" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="input w-full"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            <button className="btn btn-primary btn-block mt-2" type="submit" disabled={busy}>
              {busy && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="divider">or</div>
          <button
            className="btn btn-outline btn-block"
            type="button"
            onClick={handleGoogle}
            disabled={busy}
          >
            Continue with Google
          </button>

          <p className="text-center text-sm">
            New here?{" "}
            <Link className="underline" href="/register">
              Create a customer account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
