import { Conversation, Message } from "./chat";

export interface DatabaseSchema {
  conversations: Conversation;
  messages: Message;
}

export type StoreNames = "conversations" | "messages";

export const DB_NAME = "ai-chat-db";
export const DB_VERSION = 1;
