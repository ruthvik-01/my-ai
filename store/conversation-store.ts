import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { Conversation, Message } from "@/types/chat";
import { generateId } from "@/utils/message-utils";
import { STORAGE_KEYS } from "@/lib/constants";

interface ConversationState {
  conversations: Conversation[];
  activeConversationId: string | null;
  searchQuery: string;
}

interface ConversationActions {
  createConversation: (title?: string) => string;
  renameConversation: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  setActiveConversation: (id: string | null) => void;
  updateConversation: (id: string, updates: Partial<Conversation>) => void;
  updateConversationTimestamp: (id: string) => void;
  setSearchQuery: (query: string) => void;
  getConversation: (id: string) => Conversation | undefined;
  getFilteredConversations: () => Conversation[];
  exportConversations: () => string;
  importConversations: (json: string) => boolean;
}

type ConversationStore = ConversationState & ConversationActions;

const generateTitle = (index: number) => `Chat ${index}`;

export const useConversationStore = create<ConversationStore>()(
  persist(
    (set, get) => ({
      conversations: [],
      activeConversationId: null,
      searchQuery: "",

      createConversation: (title) => {
        const id = generateId();
        const { conversations } = get();
        const newTitle = title || generateTitle(conversations.length + 1);
        const newConversation: Conversation = {
          id,
          title: newTitle,
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((state) => ({
          conversations: [newConversation, ...state.conversations],
          activeConversationId: id,
        }));
        return id;
      },

      renameConversation: (id, title) => {
        if (!title.trim()) return;
        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === id ? { ...conv, title: title.trim() } : conv
          ),
        }));
      },

      deleteConversation: (id) => {
        set((state) => {
          const newConversations = state.conversations.filter(
            (conv) => conv.id !== id
          );
          return {
            conversations: newConversations,
            activeConversationId:
              state.activeConversationId === id
                ? newConversations[0]?.id || null
                : state.activeConversationId,
          };
        });
      },

      setActiveConversation: (id) => set({ activeConversationId: id }),

      updateConversation: (id, updates) => {
        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === id ? { ...conv, ...updates, updatedAt: Date.now() } : conv
          ),
        }));
      },

      updateConversationTimestamp: (id) => {
        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === id ? { ...conv, updatedAt: Date.now() } : conv
          ),
        }));
      },

      setSearchQuery: (query) => set({ searchQuery: query }),

      getConversation: (id) => {
        return get().conversations.find((conv) => conv.id === id);
      },

      getFilteredConversations: () => {
        const { conversations, searchQuery } = get();
        if (!searchQuery.trim()) {
          return conversations.sort((a, b) => b.updatedAt - a.updatedAt);
        }
        const query = searchQuery.toLowerCase();
        return conversations
          .filter(
            (conv) =>
              conv.title.toLowerCase().includes(query) ||
              conv.messages.some((msg) =>
                msg.content.toLowerCase().includes(query)
              )
          )
          .sort((a, b) => b.updatedAt - a.updatedAt);
      },

      exportConversations: () => {
        const { conversations } = get();
        return JSON.stringify(conversations, null, 2);
      },

      importConversations: (json) => {
        try {
          const imported = JSON.parse(json) as Conversation[];
          if (!Array.isArray(imported)) return false;

          set((state) => {
            const existingIds = new Set(state.conversations.map((c) => c.id));
            const newConversations = imported.filter(
              (c) => !existingIds.has(c.id)
            );
            return {
              conversations: [...newConversations, ...state.conversations],
            };
          });
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: STORAGE_KEYS.SETTINGS.replace("settings", "conversations"),
      partialize: (state) => ({
        conversations: state.conversations,
        activeConversationId: state.activeConversationId,
      }),
    }
  )
);
