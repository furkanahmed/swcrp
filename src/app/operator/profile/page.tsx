"use client";

import { useEffect, useRef, useState } from "react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { apiFetch } from "@/lib/api";
import { validateProfileFields } from "@/lib/profileValidation";

interface OperatorProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  image: string | null;
  role: string;
}

interface Feedback {
  type: "success" | "error";
  message: string;
}

export default function OperatorProfilePage() {
  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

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
        const current = result.profile as OperatorProfile;
        setProfile(current);
        setName(current.name);
        setPhone(current.phone);
        setImage(current.image);
        setImagePreview(current.image);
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

  async function uploadImage(file: File) {
    setFeedback(null);
    setFieldErrors((current) => ({ ...current, image: "" }));

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        image: "Only JPG, PNG, or WebP images are allowed.",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((current) => ({
        ...current,
        image: "Image must be 5 MB or smaller.",
      }));
      return;
    }

    setUploading(true);
    setImagePreview(URL.createObjectURL(file));
    try {
      const form = new FormData();
      form.append("image", file);
      const response = await apiFetch("/api/uploads/profile-image", {
        method: "POST",
        body: form,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message ?? "Could not upload your profile image.");
      }
      setImage(result.url as string);
      setImagePreview(result.url as string);
      setFeedback({ type: "success", message: "Profile image uploaded. Save to keep it." });
    } catch (error) {
      setImagePreview(profile?.image ?? null);
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Could not upload your profile image.",
      });
    } finally {
      setUploading(false);
    }
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    if (!validate()) return;

    setSaving(true);
    try {
      const response = await apiFetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim(), phone: phone.trim(), image }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        if (result?.errors) setFieldErrors(result.errors);
        throw new Error(result?.message ?? "Could not update your profile.");
      }
      const updated = result.profile as OperatorProfile;
      setProfile(updated);
      setName(updated.name);
      setPhone(updated.phone);
      setImage(updated.image);
      setImagePreview(updated.image);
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
    setImage(profile.image);
    setImagePreview(profile.image);
    setFieldErrors({});
    setFeedback(null);
  }

  return (
    <>
      <DashboardPageHeader
        title="My Profile"
        description="View and update your operator profile."
      />

      {loadError && (
        <div role="alert" className="alert alert-error mb-4">
          <span>{loadError}</span>
        </div>
      )}

      {loading ? (
        <div className="card border border-base-300 bg-base-100" aria-busy="true" aria-label="Loading profile">
          <div className="card-body space-y-4">
            <div className="skeleton h-24 w-24 rounded-full" />
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="skeleton h-11 w-full" />
              <div className="skeleton h-11 w-full" />
            </div>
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
              <section className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="avatar">
                  <div className="h-24 w-24 rounded-full border border-base-300 bg-base-200">
                    {imagePreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imagePreview} alt={`${profile.name} profile`} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-3xl font-semibold text-base-content/50">
                        {name.trim().charAt(0).toUpperCase() || "O"}
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadImage(file);
                      event.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={uploading}
                      onClick={() => fileRef.current?.click()}
                    >
                      {uploading && <span className="loading loading-spinner loading-xs" aria-hidden="true" />}
                      {uploading ? "Uploading..." : "Change photo"}
                    </button>
                    {(imagePreview || image) && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm text-error"
                        onClick={() => {
                          setImage(null);
                          setImagePreview(null);
                          setFieldErrors((current) => ({ ...current, image: "" }));
                        }}
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-base-content/60">JPG, PNG, or WebP. Maximum 5 MB.</p>
                  {fieldErrors.image && <p className="text-sm text-error">{fieldErrors.image}</p>}
                </div>
              </section>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="operator-profile-name" className="mb-1 block text-sm font-medium">
                    Full name
                  </label>
                  <input
                    id="operator-profile-name"
                    className={`input w-full ${fieldErrors.name ? "input-error" : ""}`}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={100}
                    aria-invalid={fieldErrors.name ? "true" : undefined}
                    aria-describedby={fieldErrors.name ? "operator-profile-name-error" : undefined}
                  />
                  {fieldErrors.name && (
                    <p id="operator-profile-name-error" className="mt-1 text-sm text-error">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="operator-profile-email" className="mb-1 block text-sm font-medium">
                    Email address
                  </label>
                  <input
                    id="operator-profile-email"
                    className="input w-full"
                    value={profile.email}
                    readOnly
                  />
                  <p className="mt-1 text-sm text-base-content/60">
                    Email address cannot be changed.
                  </p>
                </div>
                <div>
                  <label htmlFor="operator-profile-phone" className="mb-1 block text-sm font-medium">
                    Phone number
                  </label>
                  <input
                    id="operator-profile-phone"
                    className={`input w-full ${fieldErrors.phone ? "input-error" : ""}`}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    maxLength={30}
                    aria-invalid={fieldErrors.phone ? "true" : undefined}
                    aria-describedby={fieldErrors.phone ? "operator-profile-phone-error" : undefined}
                  />
                  {fieldErrors.phone && (
                    <p id="operator-profile-phone-error" className="mt-1 text-sm text-error">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="operator-profile-role" className="mb-1 block text-sm font-medium">
                    Account role
                  </label>
                  <input
                    id="operator-profile-role"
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
                  disabled={saving || uploading}
                  onClick={resetForm}
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving || uploading}
                >
                  {saving && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : null}
    </>
  );
}
