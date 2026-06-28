"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/store/settings-store";
import { useModelStore } from "@/store/model-store";
import { fetchModelsList } from "@/services/models-api";

export function useModels() {
  const { apiUrl, apiKey } = useSettingsStore();
  const { setModels, setLoading, setError } = useModelStore();

  useEffect(() => {
    if (!apiUrl) {
      setError("API URL not configured");
      return;
    }

    let canceled = false;

    async function loadModels() {
      setLoading(true);
      setError(null);

      try {
        const models = await fetchModelsList(apiUrl, apiKey);
        if (!canceled) {
          setModels(models.map((m) => ({ ...m, name: m.id })));
        }
      } catch (err) {
        if (!canceled) {
          setError(err instanceof Error ? err.message : "Failed to load models");
        }
      } finally {
        if (!canceled) {
          setLoading(false);
        }
      }
    }

    loadModels();

    return () => {
      canceled = true;
    };
  }, [apiUrl, apiKey, setModels, setLoading, setError]);
}
