import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Settings, SettingsState, DEFAULT_SETTINGS } from "@/types/settings";
import { STORAGE_KEYS } from "@/lib/constants";

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_SETTINGS,
      isHydrated: false,

      setApiUrl: (url: string) => set({ apiUrl: url }),
      setApiKey: (key: string) => set({ apiKey: key }),
      setTheme: (theme: Settings["theme"]) => set({ theme }),
      setStreaming: (streaming: boolean) => set({ streaming }),
      setTemperature: (temperature: number) =>
        set({ temperature: Math.max(0, Math.min(2, temperature)) }),
      setMaxTokens: (maxTokens: number) =>
        set({ maxTokens: Math.max(1, Math.min(32000, maxTokens)) }),
      setGlassmorphismIntensity: (intensity: Settings["glassmorphismIntensity"]) =>
        set({ glassmorphismIntensity: intensity }),

      resetSettings: () => set(DEFAULT_SETTINGS),
      setHydrated: () => set({ isHydrated: true }),

      getApiHeaders: () => {
        const { apiKey } = get();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (apiKey) {
          headers["Authorization"] = `Bearer ${apiKey}`;
        }
        return headers;
      },
    }),
    {
      name: STORAGE_KEYS.SETTINGS,
      partialize: (state) => ({
        apiUrl: state.apiUrl,
        apiKey: state.apiKey,
        theme: state.theme,
        streaming: state.streaming,
        temperature: state.temperature,
        maxTokens: state.maxTokens,
        glassmorphismIntensity: state.glassmorphismIntensity,
      }),
      onRehydrateStorage: () => {
        return (state) => {
          state?.setHydrated();
        };
      },
    }
  )
);


