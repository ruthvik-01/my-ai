import { API } from "@/lib/constants";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface RequestConfig extends RequestInit {
  retries?: number;
  timeout?: number;
}

export async function fetchWithConfig(
  url: string,
  config: RequestConfig = {}
): Promise<Response> {
  const { retries = API.RETRIES, timeout = API.TIMEOUT, ...options } = config;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      let errorCode = "unknown_error";

      try {
        const errorData = await response.json();
        errorMessage = errorData.error?.message || errorMessage;
        errorCode = errorData.error?.code || errorCode;
      } catch {
        // Ignore JSON parse errors
      }

      throw new ApiError(errorMessage, response.status, errorCode);
    }

    return response;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error) {
      if (error.name === "AbortError") {
        throw new ApiError("Request timed out", 408, "timeout");
      }
      throw new ApiError(error.message, 0, "network_error");
    }

    throw new ApiError("Unknown error", 0, "unknown_error");
  }
}

export async function fetchWithRetry(
  url: string,
  config: RequestConfig = {}
): Promise<Response> {
  const { retries = API.RETRIES, ...options } = config;
  let lastError: ApiError | undefined;

  for (let i = 0; i < retries; i++) {
    try {
      return await fetchWithConfig(url, { ...options, retries: 0 });
    } catch (error) {
      if (error instanceof ApiError) {
        lastError = error;

        // Don't retry on client errors (4xx except 429)
        if (error.status >= 400 && error.status < 500 && error.status !== 429) {
          throw error;
        }
      }

      // Wait before retry (exponential backoff)
      if (i < retries - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, API.RETRY_DELAY * Math.pow(2, i))
        );
      }
    }
  }

  throw lastError || new ApiError("Max retries exceeded", 0, "max_retries");
}

export function buildApiUrl(baseUrl: string, endpoint: string): string {
  const cleanBase = baseUrl.replace(/\/$/, "");
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${cleanBase}${cleanEndpoint}`;
}
