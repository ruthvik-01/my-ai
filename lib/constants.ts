export const APP_NAME = "AI Chat";

export const DEFAULTS = {
  TEMPERATURE: 0.7,
  MAX_TOKENS: 4096,
  THEME: "dark" as const,
  STREAMING: true,
  SIDEBAR_WIDTH: 280,
  SIDEBAR_MIN_WIDTH: 200,
  SIDEBAR_MAX_WIDTH: 400,
};

export const API = {
  TIMEOUT: 60000,
  RETRIES: 3,
  RETRY_DELAY: 1000,
  ENDPOINTS: {
    CHAT: "/v1/chat/completions",
    MODELS: "/v1/models",
  },
};

export const STORAGE_KEYS = {
  SETTINGS: "ai-chat-settings",
  THEME: "ai-chat-theme",
  SIDEBAR_STATE: "ai-chat-sidebar",
};

export const DB_CONFIG = {
  NAME: "ai-chat-db",
  VERSION: 1,
  STORES: {
    CONVERSATIONS: "conversations",
    MESSAGES: "messages",
  },
};

export const ANIMATION = {
  DURATION: {
    FAST: 0.15,
    NORMAL: 0.25,
    SLOW: 0.4,
  },
  EASE: {
    DEFAULT: [0.25, 0.1, 0.25, 1],
    SPRING: { type: "spring" as const, stiffness: 300, damping: 30 },
  },
};

export const MESSAGE = {
  MAX_LENGTH: 32000,
  STREAM_CHUNK_SIZE: 10,
};
