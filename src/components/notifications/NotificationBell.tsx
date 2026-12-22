"use client";

import { useEffect, useId, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import type {
  NotificationItem,
  NotificationListResponse,
} from "@/types/notification";

const PAGE_SIZE = 10;

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function formatNotificationTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : timeFormatter.format(date);
}

interface NotificationReadResponse {
  success: boolean;
  message?: string;
  notification?: NotificationItem;
}

// Shared bell for every role dashboard. It fetches only the logged-in user's
// notifications through normal API calls (no WebSocket) and shows recent ones.
export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markError, setMarkError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadNotifications() {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `/api/notifications?page=1&limit=${PAGE_SIZE}`
        );
        const result = (await response
          .json()
          .catch(() => null)) as NotificationListResponse | null;

        if (cancelled) return;

        if (!response.ok || !result?.success) {
          throw new Error(
            result?.message ?? "Could not load notifications. Please try again."
          );
        }

        setNotifications(result.notifications);
        setUnreadCount(result.unreadCount);
        setTotal(result.pagination.total);
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load notifications. Please try again."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadNotifications();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function toggleDropdown() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setMarkError("");
    // Refresh every time the dropdown opens so new events are shown.
    setRefreshKey((key) => key + 1);
  }

  function retryLoad() {
    setRefreshKey((key) => key + 1);
  }

  async function markAsRead(notification: NotificationItem) {
    if (notification.isRead || markingId) return;

    setMarkingId(notification._id);
    setMarkError("");

    try {
      const response = await apiFetch(
        `/api/notifications/${notification._id}/read`,
        { method: "PATCH" }
      );
      const result = (await response
        .json()
        .catch(() => null)) as NotificationReadResponse | null;

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message ?? "Could not mark this notification as read."
        );
      }

      const updated = result.notification;
      setNotifications((current) =>
        current.map((item) =>
          item._id === notification._id
            ? { ...item, ...(updated ?? {}), isRead: true }
            : item
        )
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (readError) {
      setMarkError(
        readError instanceof Error
          ? readError.message
          : "Could not mark this notification as read."
      );
    } finally {
      setMarkingId(null);
    }
  }

  const initialLoading = loading && notifications.length === 0;

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-ghost btn-circle relative"
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggleDropdown}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
          />
        </svg>
        {unreadCount > 0 && (
          <span
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#4F2100] px-1 text-[11px] font-semibold leading-none text-white"
            aria-hidden="true"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="fixed left-4 right-4 top-[4.5rem] z-50 flex max-h-[calc(100vh-6rem)] flex-col overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:max-h-[32rem] sm:w-96"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-base-300 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">Notifications</h2>
              <p className="text-xs text-base-content/70" aria-live="polite">
                {initialLoading
                  ? "Loading notifications..."
                  : unreadCount > 0
                    ? `${unreadCount} unread`
                    : "You are all caught up"}
              </p>
            </div>
            {loading && !initialLoading && (
              <span
                className="loading loading-spinner loading-xs text-primary"
                aria-label="Refreshing notifications"
              />
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {initialLoading ? (
              <div
                className="space-y-3 p-4"
                aria-busy="true"
                aria-label="Loading notifications"
              >
                {Array.from({ length: 3 }, (_, index) => (
                  <div key={index} className="space-y-2">
                    <div className="skeleton h-4 w-1/2" />
                    <div className="skeleton h-3 w-full" />
                    <div className="skeleton h-3 w-2/3" />
                  </div>
                ))}
              </div>
            ) : (
              <>
                {error && (
                  <div role="alert" className="alert alert-error alert-soft m-3 text-sm">
                    <span className="flex-1">{error}</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={retryLoad}
                    >
                      Try again
                    </button>
                  </div>
                )}

                {markError && (
                  <div role="alert" className="alert alert-error alert-soft mx-3 mt-3 text-sm">
                    <span>{markError}</span>
                  </div>
                )}

                {!error && notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="font-medium">No notifications yet</p>
                    <p className="mt-1 text-sm text-base-content/70">
                      Updates about your collection requests will appear here.
                    </p>
                  </div>
                ) : notifications.length > 0 ? (
                  <ul className="divide-y divide-base-300">
                    {notifications.map((notification) => (
                      <li
                        key={notification._id}
                        className={notification.isRead ? "" : "bg-base-200/50"}
                      >
                        <div className="flex items-start gap-3 px-4 py-3">
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              notification.isRead ? "bg-base-300" : "bg-[#4F2100]"
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold">{notification.title}</p>
                            <p className="mt-0.5 break-words text-sm text-base-content/80">
                              {notification.message}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <time
                                dateTime={notification.createdAt}
                                className="text-xs text-base-content/70"
                              >
                                {formatNotificationTime(notification.createdAt)}
                              </time>
                              {notification.isRead ? (
                                <span className="text-xs font-medium text-base-content/70">
                                  Read
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-xs"
                                  disabled={markingId !== null}
                                  onClick={() => markAsRead(notification)}
                                  aria-label={`Mark "${notification.title}" as read`}
                                >
                                  {markingId === notification._id ? (
                                    <>
                                      <span
                                        className="loading loading-spinner loading-xs"
                                        aria-hidden="true"
                                      />
                                      Marking...
                                    </>
                                  ) : (
                                    "Mark as read"
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            )}
          </div>

          {total > notifications.length && (
            <p className="shrink-0 border-t border-base-300 px-4 py-2 text-xs text-base-content/70">
              Showing the latest {notifications.length} of {total} notifications.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
