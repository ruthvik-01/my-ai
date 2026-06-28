import { create } from "zustand";
import { Message, ChatState } from "@/types/chat";
import { generateId } from "@/utils/message-utils";

interface ChatActions {
  addMessage: (message: Omit<Message, "id" | "timestamp">) => Message;
  updateLastMessage: (content: string) => void;
  appendToLastMessage: (content: string) => void;
  setStreaming: (streaming: boolean) => void;
  setError: (error: string | null) => void;
  setAbortController: (controller: AbortController | null) => void;
  abortStream: () => void;
  clearChat: () => void;
  setActiveConversation: (id: string | null) => void;
  loadMessages: (messages: Message[]) => void;
}

export const useChatStore = create<ChatState & ChatActions>((set, get) => ({
  messages: [],
  isStreaming: false,
  error: null,
  activeConversationId: null,

  addMessage: (message) => {
    const newMessage: Message = {
      ...message,
      id: generateId(),
      timestamp: Date.now(),
    };
    set((state) => ({
      messages: [...state.messages, newMessage],
    }));
    return newMessage;
  },

  updateLastMessage: (content) => {
    set((state) => {
      if (state.messages.length === 0) return state;
      const lastMessage = state.messages[state.messages.length - 1];
      const updatedMessages = [...state.messages];
      updatedMessages[updatedMessages.length - 1] = {
        ...lastMessage,
        content,
      };
      return { messages: updatedMessages };
    });
  },

  appendToLastMessage: (content) => {
    set((state) => {
      if (state.messages.length === 0) return state;
      const lastMessage = state.messages[state.messages.length - 1];
      const updatedMessages = [...state.messages];
      updatedMessages[updatedMessages.length - 1] = {
        ...lastMessage,
        content: lastMessage.content + content,
      };
      return { messages: updatedMessages };
    });
  },

  setStreaming: (streaming) => set({ isStreaming: streaming }),
  setError: (error) => set({ error }),
  setAbortController: () => {
    // Handled in service layer
  },

  abortStream: () => {
    set({ isStreaming: false });
  },

  clearChat: () =>
    set({
      messages: [],
      isStreaming: false,
      error: null,
    }),

  setActiveConversation: (id) => set({ activeConversationId: id }),

  loadMessages: (messages) => set({ messages }),
}));
