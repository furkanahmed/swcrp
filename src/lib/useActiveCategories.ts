"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL } from "@/lib/apiBase";
import type { Category } from "@/types/category";

// Shared loader for the public active-only category list (GET /api/categories).
// Used by the footer and public pages so the fetch logic lives in one place.
export function useActiveCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/categories`, {
          signal: controller.signal,
        });
        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          throw new Error("Could not load categories.");
        }

        setCategories(Array.isArray(result.categories) ? result.categories : []);
      } catch {
        if (!controller.signal.aborted) {
          setCategories([]);
          setFailed(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, [reloadKey]);

  const retry = useCallback(() => {
    setLoading(true);
    setFailed(false);
    setReloadKey((key) => key + 1);
  }, []);

  return { categories, loading, failed, retry };
}
