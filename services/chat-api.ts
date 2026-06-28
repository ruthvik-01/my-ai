import {
  ChatCompletionRequest,
  ChatCompletionResponse,
  StreamCallback,
} from "@/types/api";
import { fetchWithConfig, buildApiUrl, ApiError } from "./api-client";
import { API } from "@/lib/constants";

export async function sendChatMessage(
  apiUrl: string,
  apiKey: string,
  request: ChatCompletionRequest
): Promise<ChatCompletionResponse> {
  const url = buildApiUrl(apiUrl, API.ENDPOINTS.CHAT);

  const response = await fetchWithConfig(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
    },
    body: JSON.stringify(request),
  });

  return response.json();
}

export async function* streamChatMessage(
  apiUrl: string,
  apiKey: string,
  request: ChatCompletionRequest,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const url = buildApiUrl(apiUrl, API.ENDPOINTS.CHAT);

  const response = await fetchWithConfig(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
    },
    body: JSON.stringify({ ...request, stream: true }),
    signal,
  });

  const reader = response.body?.getReader();
  if (!reader) {
    throw new ApiError("No response body", 0, "no_body");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // Process SSE chunks
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data:")) continue;

        const data = trimmed.slice(5).trim();

        if (data === "[DONE]") {
          return;
        }

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            yield content;
          }

          // Check for finish reason
          const finishReason = parsed.choices?.[0]?.finish_reason;
          if (finishReason) {
            return;
          }
        } catch {
          // Skip invalid JSON
          continue;
        }
      }
    }

    // Process remaining buffer
    if (buffer.trim()) {
      const trimmed = buffer.trim();
      if (trimmed.startsWith("data:")) {
        const data = trimmed.slice(5).trim();
        if (data !== "[DONE]") {
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              yield content;
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function streamChatMessageWithCallback(
  apiUrl: string,
  apiKey: string,
  request: ChatCompletionRequest,
  onChunk: StreamCallback,
  abortController: AbortController
): Promise<void> {
  try {
    const stream = streamChatMessage(
      apiUrl,
      apiKey,
      request,
      abortController.signal
    );

    for await (const chunk of stream) {
      onChunk(chunk, false);
    }

    onChunk("", true);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      onChunk("", true);
      return;
    }
    throw error;
  }
}
