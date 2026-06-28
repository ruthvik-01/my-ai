export type Theme = "dark" | "light" | "system";
export type GlassmorphismIntensity = "low" | "medium" | "high";

export interface Settings {
  apiUrl: string;
  apiKey: string;
  theme: Theme;
  streaming: boolean;
  temperature: number;
  maxTokens: number;
  glassmorphismIntensity: GlassmorphismIntensity;
}

export interface SettingsState extends Settings {
  isHydrated: boolean;
  setApiUrl: (url: string) => void;
  setApiKey: (key: string) => void;
  setTheme: (theme: Theme) => void;
  setStreaming: (streaming: boolean) => void;
  setTemperature: (temp: number) => void;
  setMaxTokens: (tokens: number) => void;
  setGlassmorphismIntensity: (intensity: GlassmorphismIntensity) => void;
  resetSettings: () => void;
  setHydrated: () => void;
  getApiHeaders: () => Record<string, string>;
}

export const DEFAULT_SETTINGS: Settings = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "",
  apiKey: process.env.NEXT_PUBLIC_API_KEY || "",
  theme: "dark",
  streaming: true,
  temperature: 0.7,
  maxTokens: 4096,
  glassmorphismIntensity: "medium",
};
