"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole } from "@/lib/auth-permissions";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);

    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
      });

      if (result.error) {
        setError(result.error.message ?? "Registration failed. Please try again.");
        return;
      }

      setSuccess("Account created successfully! Redirecting...");
      router.push(dashboardForRole(result.data?.user.role));
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 p-4">
      <div className="card card-border w-full max-w-md bg-base-100 shadow-xl">
        <div className="card-body gap-4">
          <div>
            <h1 className="card-title text-2xl">Create your account</h1>
            <p className="text-sm text-base-content/70">
              Request waste collection and track every step.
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
            <label className="text-sm font-medium" htmlFor="name">
              Full name
            </label>
            <input
              id="name"
              className="input w-full"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />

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

            <label className="text-sm font-medium" htmlFor="phone">
              Phone number
            </label>
            <input
              id="phone"
              className="input w-full"
              type="tel"
              autoComplete="tel"
              placeholder="+8801XXXXXXXXX"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />

            <label className="text-sm font-medium" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="input w-full"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            <button className="btn btn-primary btn-block mt-2" type="submit" disabled={busy}>
              {busy && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
              {busy ? "Creating account..." : "Register as customer"}
            </button>
          </form>

          <p className="text-center text-sm">
            Already have an account?{" "}
            <Link className="underline" href="/login">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
