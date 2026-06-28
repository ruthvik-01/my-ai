"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { User, Bot, RefreshCw, Copy, Pencil } from "lucide-react";
import { Message } from "@/types/chat";
import { MessageContent } from "./message-content";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useCopy } from "@/hooks/use-copy";
import { formatTimestamp } from "@/utils/message-utils";

interface MessageItemProps {
  message: Message;
  index: number;
  isStreaming?: boolean;
  onRegenerate?: () => void;
  onEdit?: () => void;
}

export function MessageItem({
  message,
  index,
  isStreaming,
  onRegenerate,
  onEdit,
}: MessageItemProps) {
  const { copied, copy } = useCopy();
  const isUser = message.role === "user";
  const isAssistant = message.role === "assistant";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className={cn(
        "flex w-full gap-3 p-4",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <Avatar className={cn("shrink-0", isUser ? "bg-primary" : "bg-muted")}>
        <AvatarFallback className={cn(
          isUser ? "text-primary-foreground" : "text-foreground"
        )}>
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </AvatarFallback>
      </Avatar>

      {/* Message bubble */}
      <div className={cn("flex flex-col max-w-[85%]", isUser ? "items-end" : "items-start")}>
        <GlassCard
          intensity={isUser ? "low" : "medium"}
          className={cn(
            "px-4 py-3",
            isUser && "bg-primary text-primary-foreground"
          )}
        >
          {isUser ? (
            <div className="whitespace-pre-wrap">{message.content}</div>
          ) : (
            <MessageContent
              content={message.content}
              isStreaming={isStreaming}
            />
          )}
        </GlassCard>

        {/* Timestamp and actions */}
        <div
          className={cn(
            "flex items-center gap-2 mt-1",
            "opacity-0 group-hover:opacity-100 transition-opacity"
          )}
        >
          <span className="text-xs text-muted-foreground">
            {formatTimestamp(message.timestamp)}
          </span>

          {/* Action buttons */}
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => copy(message.content)}
            >
              {copied ? (
                <span className="text-xs text-green-400">Copied</span>
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </Button>

            {isAssistant && onRegenerate && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={onRegenerate}
              >
                <RefreshCw className="h-3 w-3" />
              </Button>
            )}

            {isUser && onEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={onEdit}
              >
                <Pencil className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
