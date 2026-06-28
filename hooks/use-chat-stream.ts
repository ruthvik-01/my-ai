"use client";

import { useCallback, useRef, useState } from "react";
import { useChatStore } from "@/store/chat-store";
import { useSettingsStore } from "@/store/settings-store";
import { useConversationStore } from "@/store/conversation-store";
import { useModelStore } from "@/store/model-store";
import { streamChatMessageWithCallback } from "@/services/chat-api";
import { createMessageTitle, formatTimestamp } from "@/utils/message-utils";
import { ApiError } from "@/services/api-client";

interface UseChatStreamReturn {
  isStreaming: boolean;
  error: string | null;
  abortController: AbortController | null;
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  retryLastMessage: () => Promise<void>;
}

export function useChatStream(): UseChatStreamReturn {
  const abortControllerRef = useRef<AbortController | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const { apiUrl, apiKey, streaming, temperature, maxTokens } =
    useSettingsStore();
  const { selectedModel } = useModelStore();
  const {
    messages,
    isStreaming,
    addMessage,
    appendToLastMessage,
    setStreaming,
    setError,
  } = useChatStore();
  const { activeConversationId, createConversation, updateConversation } =
    useConversationStore();

  const sendMessage = useCallback(
    async (content: string) => {
      if (!apiUrl) {
        setError("API URL not configured. Please check settings.");
        return;
      }

      if (!selectedModel) {
        setError("No model selected. Please select a model first.");
        return;
      }

      // Ensure we have a conversation
      let conversationId = activeConversationId;
      if (!conversationId) {
        conversationId = createConversation();
        updateConversation(conversationId, { title: createMessageTitle(content) });
      }

      // Add user message
      addMessage({
        role: "user",
        content,
        conversationId,
      });

      setStreaming(true);
      setError(null);
      setLocalError(null);

      // Prepare messages for API
      const apiMessages = messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      // Add system message if none exists
      if (!apiMessages.some((m) => m.role === "system")) {
        apiMessages.unshift({
          role: "system",
          content: "You are a helpful assistant.",
        });
      }

      apiMessages.push({ role: "user", content });

      // Add assistant message placeholder
      addMessage({
        role: "assistant",
        content: "",
        conversationId,
      });

      if (streaming) {
        // Streaming mode
        abortControllerRef.current = new AbortController();

        try {
          await streamChatMessageWithCallback(
            apiUrl,
            apiKey,
            {
              model: selectedModel,
              messages: apiMessages,
              stream: true,
              temperature,
              max_tokens: maxTokens,
            },
            (chunk, done) => {
              if (done) {
                setStreaming(false);
              } else if (chunk) {
                appendToLastMessage(chunk);
              }
            },
            abortControllerRef.current
          );

          // Update conversation with messages
          updateConversation(conversationId, {
            messages: [
              ...messages,
              ...useChatStore.getState().messages.slice(-2),
            ],
          });
        } catch (error) {
          setStreaming(false);
          if (error instanceof ApiError) {
            const errorMsg = `API Error: ${error.message}`;
            setLocalError(errorMsg);
            setError(errorMsg);
          } else if (error instanceof Error && error.name !== "AbortError") {
            const errorMsg = `Error: ${error.message}`;
            setLocalError(errorMsg);
            setError(errorMsg);
          }
        } finally {
          abortControllerRef.current = null;
        }
      } else {
        // Non-streaming mode (fallback)
        try {
          const response = await fetch(`${apiUrl}/v1/chat/completions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
            },
            body: JSON.stringify({
              model: selectedModel,
              messages: apiMessages,
              stream: false,
              temperature,
              max_tokens: maxTokens,
            }),
          });

          if (!response.ok) {
            throw new ApiError(
              `HTTP ${response.status}: ${response.statusText}`,
              response.status,
              "http_error"
            );
          }

          const data = await response.json();
          const assistantContent =
            data.choices?.[0]?.message?.content || "";

          // Placeholder already added, update it
          const { messages: currentMessages, updateLastMessage } =
            useChatStore.getState();
          const lastMessage = currentMessages[currentMessages.length - 1];
          if (lastMessage?.role === "assistant") {
            updateLastMessage(assistantContent);
          }

          // Update conversation
          updateConversation(conversationId, {
            messages: [
              ...messages,
              ...useChatStore.getState().messages.slice(-2),
            ],
          });
        } catch (error) {
          if (error instanceof ApiError) {
            const errorMsg = `API Error: ${error.message}`;
            setLocalError(errorMsg);
            setError(errorMsg);
          } else if (error instanceof Error) {
            const errorMsg = `Error: ${error.message}`;
            setLocalError(errorMsg);
            setError(errorMsg);
          }
        } finally {
          setStreaming(false);
        }
      }
    },
    [
      apiUrl,
      apiKey,
      streaming,
      selectedModel,
      temperature,
      maxTokens,
      messages,
      activeConversationId,
      addMessage,
      appendToLastMessage,
      setStreaming,
      setError,
      createConversation,
      updateConversation,
    ]
  );

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStreaming(false);
  }, [setStreaming]);

  const retryLastMessage = useCallback(async () => {
    const { messages } = useChatStore.getState();
    const lastUserMessage = [...messages]
      .reverse()
      .find((m) => m.role === "user");
    if (lastUserMessage) {
      // Remove the last assistant message if any
      const lastMessage = messages[messages.length - 1];
      if (lastMessage?.role === "assistant") {
        useChatStore.setState((state) => ({
          messages: state.messages.slice(0, -1),
        }));
      }
      await sendMessage(lastUserMessage.content);
    }
  }, [sendMessage]);

  return {
    isStreaming,
    error: localError || useChatStore.getState().error,
    abortController: abortControllerRef.current,
    sendMessage,
    stopGeneration,
    retryLastMessage,
  };
}
