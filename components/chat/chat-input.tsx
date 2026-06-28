"use client";

import * as React from "react";
import { Send, Square, Paperclip, Image } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { useAutoResize } from "@/hooks/use-auto-resize";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (message: string) => void;
  onStop?: () => void;
  isStreaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({
  onSend,
  onStop,
  isStreaming,
  disabled,
  placeholder = "Message...",
}: ChatInputProps) {
  const [input, setInput] = React.useState("");
  const { textareaRef, adjustHeight } = useAutoResize(10, 1);

  const handleSubmit = React.useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();

      const trimmed = input.trim();
      if (!trimmed || isStreaming || disabled) return;

      onSend(trimmed);
      setInput("");

      // Reset height
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    },
    [input, isStreaming, disabled, onSend, textareaRef]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  const handleChange = React.useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInput(e.target.value);
      adjustHeight();
    },
    [adjustHeight]
  );

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <GlassCard intensity="high" className="relative">
        <div className="flex items-end gap-2 p-3">
          {/* Attachment button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 h-10 w-10 rounded-full hover:bg-white/10"
            disabled={disabled}
          >
            <Paperclip className="h-5 w-5" />
          </Button>

          {/* Textarea */}
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled || isStreaming}
            rows={1}
            className={cn(
              "min-h-[44px] max-h-[200px] resize-none border-0 bg-transparent",
              "focus-visible:ring-0 focus-visible:ring-offset-0",
              "px-1 py-2.5 text-base"
            )}
          />

          {/* Send/Stop button */}
          {isStreaming ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onStop}
              className="shrink-0 h-10 w-10 rounded-full bg-destructive/20 hover:bg-destructive/30"
            >
              <Square className="h-4 w-4 fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              disabled={!input.trim() || disabled}
              className={cn(
                "shrink-0 h-10 w-10 rounded-full",
                "bg-primary hover:bg-primary/90",
                "disabled:opacity-50 disabled:pointer-events-none"
              )}
            >
              <Send className="h-4 w-4 fill-primary-foreground text-primary-foreground" />
            </Button>
          )}
        </div>

        {/* Hint */}
        <div className="px-4 pb-2 text-xs text-muted-foreground">
          Shift + Enter for new line
        </div>
      </GlassCard>
    </form>
  );
}
