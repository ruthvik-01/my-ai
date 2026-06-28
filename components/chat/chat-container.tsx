"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useChatStore } from "@/store/chat-store";
import { MessageItem } from "./message-item";
import { EmptyState } from "./empty-state";
import { ChatInput } from "./chat-input";
import { useChatStream } from "@/hooks/use-chat-stream";
import { cn } from "@/lib/utils";

interface ChatContainerProps {
  className?: string;
}

export function ChatContainer({ className }: ChatContainerProps) {
  const { messages, isStreaming } = useChatStore();
  const { sendMessage, stopGeneration, retryLastMessage } = useChatStream();
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = React.useState(true);

  // Auto-scroll to bottom
  React.useEffect(() => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, autoScroll]);

  // Handle scroll
  const handleScroll = React.useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
    setAutoScroll(isAtBottom);
  }, []);

  const hasMessages = messages.length > 0;

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Messages area */}
      <div className="flex-1 overflow-hidden relative">
        {hasMessages ? (
          <ScrollArea
            ref={scrollRef}
            onScroll={handleScroll}
            className="h-full"
          >
            <div className="min-h-full flex flex-col">
              <div className="flex-1" />
              <div className="p-4 space-y-2">
                {messages.map((message, index) => (
                  <MessageItem
                    key={message.id}
                    message={message}
                    index={index}
                    isStreaming={
                      isStreaming && index === messages.length - 1
                    }
                    onRegenerate={
                      message.role === "assistant"
                        ? retryLastMessage
                        : undefined
                    }
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>
          </ScrollArea>
        ) : (
          <EmptyState onSuggestionClick={sendMessage} />
        )}
      </div>

      {/* Input area */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="p-4 pb-6"
      >
        <ChatInput
          onSend={sendMessage}
          onStop={stopGeneration}
          isStreaming={isStreaming}
          placeholder="Type your message..."
        />
      </motion.div>
    </div>
  );
}
