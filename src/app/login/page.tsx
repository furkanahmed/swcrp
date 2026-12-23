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
            className="btn btn-outline btn-block gap-3"
            type="button"
            onClick={handleGoogle}
            disabled={busy}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 18 18"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path fill="#4285F4" d="M17.64 9.2c0-.63-.06-1.24-.16-1.82H9v3.44h4.84a4.14 4.14 0 0 1-1.8 2.71v2.26h2.92c1.71-1.58 2.68-3.9 2.68-6.59z" />
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.34A9 9 0 0 0 9 18z" />
              <path fill="#FBBC05" d="M3.97 10.72A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.94H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.06l3.01-2.34z" />
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .96 4.94l3.01 2.34C5.68 5.16 7.66 3.58 9 3.58z" />
            </svg>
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
