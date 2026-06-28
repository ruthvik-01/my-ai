"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Settings,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Trash2,
  Edit2,
  Search,
  X,
} from "lucide-react";
import { useUIStore } from "@/store/ui-store";
import { useConversationStore } from "@/store/conversation-store";
import { useChatStore } from "@/store/chat-store";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatTimestamp } from "@/utils/message-utils";

export function Sidebar() {
  const [mounted, setMounted] = React.useState(false);

  const {
    sidebar,
    setSidebarOpen,
    setSidebarCollapsed,
    setSidebarWidth,
    openSettings,
    openConfirmDelete,
    closeConfirmDelete,
    dialogs,
  } = useUIStore();

  const {
    conversations,
    activeConversationId,
    setActiveConversation,
    createConversation,
    deleteConversation,
    renameConversation,
    searchQuery,
    setSearchQuery,
    getFilteredConversations,
  } = useConversationStore();

  const { clearChat } = useChatStore();
  const [editingId, setEditingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);
  const [editTitle, setEditTitle] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  const filteredConversations = getFilteredConversations();

  React.useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  const handleNewChat = () => {
    clearChat();
    createConversation();
  };

  const handleSelectConversation = (id: string) => {
    const conversation = conversations.find((c) => c.id === id);
    if (conversation) {
      setActiveConversation(id);
      // Load messages from conversation
      // This would need to be implemented in the conversation store
    }
  };

  const handleDeleteConfirm = () => {
    if (dialogs.deleteTargetId) {
      deleteConversation(dialogs.deleteTargetId);
      closeConfirmDelete();
    }
  };

  const startRename = (id: string, currentTitle: string) => {
    setEditingId(id);
    setEditTitle(currentTitle);
  };

  const finishRename = () => {
    if (editingId && editTitle.trim()) {
      renameConversation(editingId, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle("");
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditTitle("");
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-3">
        <h1 className={cn("font-semibold", sidebar.isCollapsed && "hidden")}>
          Chat
        </h1>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNewChat}
            className="h-8 w-8"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarCollapsed(!sidebar.isCollapsed)}
            className="h-8 w-8 hidden lg:flex"
          >
            {sidebar.isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Search */}
      {!sidebar.isCollapsed && (
        <div className="px-3 pb-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1 h-7 w-7"
                onClick={() => setSearchQuery("")}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      )}

      <Separator />

      {/* Conversation list */}
      <div className="flex-1 overflow-hidden">
        {sidebar.isCollapsed ? (
          <div className="flex flex-col gap-1 p-2">
            {conversations.slice(0, 10).map((conv) => (
              <Button
                key={conv.id}
                variant="ghost"
                size="icon"
                className={cn(
                  "h-8 w-8 mx-auto",
                  activeConversationId === conv.id && "bg-accent"
                )}
                onClick={() => handleSelectConversation(conv.id)}
              >
                <MessageSquare className="h-4 w-4" />
              </Button>
            ))}
          </div>
        ) : (
          <ScrollArea className="h-full p-3">
            <div className="space-y-1">
              {!mounted ? (
                <GlassCard className="p-4 text-center text-muted-foreground text-sm">
                  Loading...
                </GlassCard>
              ) : filteredConversations.length === 0 ? (
                <GlassCard className="p-4 text-center text-muted-foreground text-sm cursor-default">
                  {searchQuery ? "No chats found" : "No chats yet"}
                </GlassCard>
              ) : (
                filteredConversations.map((conv) => (
                  <GlassCard
                    key={conv.id}
                    intensity="low"
                    className={cn(
                      "group cursor-pointer transition-colors",
                      activeConversationId === conv.id &&
                        "bg-accent/50 border-accent"
                    )}
                    onClick={() => handleSelectConversation(conv.id)}
                  >
                    <div className="flex items-center gap-2 p-2">
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        {editingId === conv.id ? (
                          <Input
                            ref={inputRef}
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={finishRename}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                finishRename();
                              } else if (e.key === "Escape") {
                                cancelRename();
                              }
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="h-7 py-1 px-2 text-sm"
                          />
                        ) : (
                          <>
                            <p className="text-sm truncate font-medium">
                              {conv.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatTimestamp(conv.updatedAt)}
                            </p>
                          </>
                        )}
                      </div>
                      {!sidebar.isCollapsed && editingId !== conv.id && (
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              startRename(conv.id, conv.title);
                            }}
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive hover:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              openConfirmDelete(conv.id);
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </GlassCard>
                ))
              )}
            </div>
          </ScrollArea>
        )}
      </div>

      <Separator />

      {/* Footer */}
      <div className="p-3">
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start",
            sidebar.isCollapsed && "justify-center px-2"
          )}
          onClick={openSettings}
        >
          <Settings className="h-4 w-4" />
          {!sidebar.isCollapsed && <span className="ml-2">Settings</span>}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebar.isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          width: sidebar.isCollapsed ? 60 : sidebar.width,
          x: sidebar.isOpen ? 0 : -sidebar.width,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className={cn(
          "fixed left-0 top-0 bottom-0 z-50 lg:static",
          "glass-strong border-r",
          sidebar.isOpen ? "translate-x-0" : "-translate-x-full lg:hidden"
        )}
        style={{ width: sidebar.isCollapsed ? 60 : sidebar.width }}
      >
        <div className="h-full flex flex-col">
          <SidebarContent />
        </div>
      </motion.aside>

      {/* Delete confirmation dialog */}
      <Dialog
        open={dialogs.confirmDeleteOpen}
        onOpenChange={closeConfirmDelete}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Chat</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this chat? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={closeConfirmDelete}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
