"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Sparkles, Code, MessageSquare, BookOpen } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  onSuggestionClick?: (suggestion: string) => void;
}

const suggestions = [
  {
    icon: MessageSquare,
    title: "Explain concepts",
    prompt: "Explain how quantum computing works in simple terms",
  },
  {
    icon: Code,
    title: "Help me code",
    prompt: "Create a React component for a todo list with TypeScript",
  },
  {
    icon: BookOpen,
    title: "Summarize text",
    prompt: "Summarize the key points of machine learning in 3 sentences",
  },
  {
    icon: Sparkles,
    title: "Creative writing",
    prompt: "Write a short story about a robot discovering art",
  },
];

export function EmptyState({ onSuggestionClick }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-8 p-8">
      {/* Logo/Title */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
            <Sparkles className="h-12 w-12 text-primary relative" />
          </div>
        </div>
        <h1 className="text-3xl font-bold mb-2">How can I help you today?</h1>
        <p className="text-muted-foreground">
          Start a conversation or try one of the suggestions below
        </p>
      </motion.div>

      {/* Suggestions grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl w-full"
      >
        {suggestions.map((suggestion, index) => (
          <motion.button
            key={suggestion.title}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.1 * index }}
            onClick={() => onSuggestionClick?.(suggestion.prompt)}
            className="text-left"
          >
            <GlassCard
              hover
              className="p-4 h-full flex flex-col gap-2 transition-all duration-200"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <suggestion.icon className="h-5 w-5 text-primary" />
                </div>
                <span className="font-medium">{suggestion.title}</span>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {suggestion.prompt}
              </p>
            </GlassCard>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}
