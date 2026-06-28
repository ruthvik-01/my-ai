export type MessageRole = "user" | "assistant" | "system";

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  conversationId: string;
  metadata?: {
    model?: string;
    tokens?: number;
    latency?: number;
  };
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  model?: string;
}

export interface ChatState {
  messages: Message[];
  isStreaming: boolean;
  error: string | null;
  activeConversationId: string | null;
}

export interface StreamChunk {
  id?: string;
  object?: string;
  created?: number;
  model?: string;
  choices?: Array<{
    index?: number;
    delta?: {
      role?: MessageRole;
      content?: string;
    };
    finish_reason?: string | null;
  }>;
}
