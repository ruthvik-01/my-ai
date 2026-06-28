export interface SidebarState {
  isOpen: boolean;
  isCollapsed: boolean;
  width: number;
}

export interface DialogState {
  settingsOpen: boolean;
  confirmDeleteOpen: boolean;
  deleteTargetId: string | null;
}

export interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
  duration?: number;
}

export interface UIState {
  sidebar: SidebarState;
  dialogs: DialogState;
  toasts: Toast[];
  isMobile: boolean;
}
