"use client";

import { authClient } from "@/lib/auth-client";

// Every Express request carries the Better Auth JWT as a Bearer token.
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const { data, error } = await authClient.token();
  if (error || !data?.token) {
    throw new Error("Session expired. Please sign in again.");
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${data.token}`);
  // FormData needs the browser to set its multipart boundary header itself.
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  return fetch(`${baseUrl}${path}`, { ...init, headers });
}
