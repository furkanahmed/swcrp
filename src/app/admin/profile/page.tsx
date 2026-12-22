"use client";

import { useEffect, useState } from "react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { apiFetch } from "@/lib/api";
import { validateProfileFields } from "@/lib/profileValidation";

interface AdminProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
}

interface Feedback {
  type: "success" | "error";
  message: string;
}

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setLoading(true);
      setLoadError("");
      try {
        const response = await apiFetch("/api/profile");
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.success) {
          throw new Error(result?.message ?? "Could not load your profile.");
        }
        const current = result.profile as AdminProfile;
        setProfile(current);
        setName(current.name);
        setPhone(current.phone);
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : "Could not load your profile.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  function validate(): boolean {
    const errors = validateProfileFields({ name, phone });
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    if (!validate()) return;

    setSaving(true);
    try {
      const response = await apiFetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        if (result?.errors) setFieldErrors(result.errors);
        throw new Error(result?.message ?? "Could not update your profile.");
      }
      const updated = result.profile as AdminProfile;
      setProfile(updated);
      setName(updated.name);
      setPhone(updated.phone);
      setFieldErrors({});
      setFeedback({ type: "success", message: "Profile updated successfully." });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Could not update your profile.",
      });
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    if (!profile) return;
    setName(profile.name);
    setPhone(profile.phone);
    setFieldErrors({});
    setFeedback(null);
  }

  return (
    <>
      <DashboardPageHeader
        title="My Profile"
        description="View and update your admin account details."
      />

      <div>
        {loadError && (
          <div role="alert" className="alert alert-error mb-4">
            <span>{loadError}</span>
          </div>
        )}

        {loading ? (
          <div className="card border border-base-300 bg-base-100">
            <div className="card-body space-y-4" aria-busy="true" aria-label="Loading profile">
              <div className="skeleton h-5 w-40" />
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="skeleton h-11 w-full" />
                <div className="skeleton h-11 w-full" />
                <div className="skeleton h-11 w-full" />
                <div className="skeleton h-11 w-full" />
              </div>
              <div className="skeleton ml-auto h-11 w-32" />
            </div>
          </div>
        ) : profile ? (
          <form onSubmit={saveProfile} noValidate>
            {feedback && (
              <div
                role={feedback.type === "error" ? "alert" : "status"}
                className={`alert mb-4 ${feedback.type === "success" ? "alert-success" : "alert-error"}`}
              >
                <span>{feedback.message}</span>
              </div>
            )}

            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body gap-6 p-5 sm:p-7">
                <div>
                  <h2 className="font-display text-title-lg text-base-content">Account details</h2>
                  <p className="mt-1 text-sm text-base-content/70">
                    Admin accounts can update their name and phone number only. Email and role
                    cannot be changed.
                  </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="admin-profile-name" className="mb-1 block text-sm font-medium">
                      Full name
                    </label>
                    <input
                      id="admin-profile-name"
                      className={`input w-full ${fieldErrors.name ? "input-error" : ""}`}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={100}
                      aria-invalid={fieldErrors.name ? "true" : undefined}
                      aria-describedby={fieldErrors.name ? "admin-profile-name-error" : undefined}
                    />
                    {fieldErrors.name && (
                      <p id="admin-profile-name-error" className="mt-1 text-sm text-error">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="admin-profile-email" className="mb-1 block text-sm font-medium">
                      Email address
                    </label>
                    <input
                      id="admin-profile-email"
                      className="input w-full"
                      value={profile.email}
                      readOnly
                    />
                    <p className="mt-1 text-sm text-base-content/60">
                      Email address cannot be changed.
                    </p>
                  </div>
                  <div>
                    <label htmlFor="admin-profile-phone" className="mb-1 block text-sm font-medium">
                      Phone number
                    </label>
                    <input
                      id="admin-profile-phone"
                      className={`input w-full ${fieldErrors.phone ? "input-error" : ""}`}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      maxLength={30}
                      aria-invalid={fieldErrors.phone ? "true" : undefined}
                      aria-describedby={fieldErrors.phone ? "admin-profile-phone-error" : undefined}
                    />
                    {fieldErrors.phone && (
                      <p id="admin-profile-phone-error" className="mt-1 text-sm text-error">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="admin-profile-role" className="mb-1 block text-sm font-medium">
                      Account role
                    </label>
                    <input
                      id="admin-profile-role"
                      className="input w-full"
                      value={profile.role}
                      readOnly
                    />
                    <p className="mt-1 text-sm text-base-content/60">
                      Account role cannot be changed.
                    </p>
                  </div>
                </div>

                {fieldErrors.account && (
                  <p role="alert" className="text-sm text-error">
                    {fieldErrors.account}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={saving}
                    onClick={resetForm}
                  >
                    Reset
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>
            </div>
          </form>
        ) : null}
      </div>
    </>
  );
}
