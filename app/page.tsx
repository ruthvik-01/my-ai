"use client";

import * as React from "react";
import { Menu } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { ChatContainer } from "@/components/chat/chat-container";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { ModelSelector } from "@/components/model/model-selector";
import { Button } from "@/components/ui/button";
import { useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Home() {
  const { sidebar, setSidebarOpen } = useUIStore();

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div
        className={cn(
          "flex flex-1 flex-col h-full transition-all duration-300",
          !sidebar.isOpen && "lg:ml-0"
        )}
      >
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between gap-4 p-4 border-b border-border/50 glass-subtle"
        >
          <div className="flex items-center gap-2">
            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </Button>

            {/* Model selector (moved to header for mobile) */}
            <div className="hidden sm:block">
              <ModelSelector className="hidden lg:flex" />
            </div>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <ModelSelector className="lg:hidden" />
          </div>
        </motion.header>

        {/* Chat container */}
        <ChatContainer />
      </div>

      {/* Settings dialog */}
      <SettingsDialog />
    </div>
  );
}
