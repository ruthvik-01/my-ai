import { create } from "zustand";
import { persist } from "zustand/middleware";
import { UIState, Toast, SidebarState, DialogState } from "@/types/ui";
import { STORAGE_KEYS, DEFAULTS } from "@/lib/constants";

interface UIActions {
  // Sidebar
  toggleSidebar: () => void;
  toggleSidebarCollapsed: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setSidebarWidth: (width: number) => void;

  // Dialogs
  openSettings: () => void;
  closeSettings: () => void;
  openConfirmDelete: (targetId: string) => void;
  closeConfirmDelete: () => void;

  // Toasts
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;

  // Mobile
  setIsMobile: (isMobile: boolean) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 9);

export const useUIStore = create<UIState & UIActions>()(
  persist(
    (set, get) => ({
      sidebar: {
        isOpen: true,
        isCollapsed: false,
        width: DEFAULTS.SIDEBAR_WIDTH,
      },
      dialogs: {
        settingsOpen: false,
        confirmDeleteOpen: false,
        deleteTargetId: null,
      },
      toasts: [],
      isMobile: false,

      toggleSidebar: () =>
        set((state) => ({
          sidebar: { ...state.sidebar, isOpen: !state.sidebar.isOpen },
        })),

      toggleSidebarCollapsed: () =>
        set((state) => ({
          sidebar: { ...state.sidebar, isCollapsed: !state.sidebar.isCollapsed },
        })),

      setSidebarOpen: (open) =>
        set((state) => ({
          sidebar: { ...state.sidebar, isOpen: open },
        })),

      setSidebarCollapsed: (collapsed) =>
        set((state) => ({
          sidebar: { ...state.sidebar, isCollapsed: collapsed },
        })),

      setSidebarWidth: (width) =>
        set((state) => ({
          sidebar: {
            ...state.sidebar,
            width: Math.min(
              DEFAULTS.SIDEBAR_MAX_WIDTH,
              Math.max(DEFAULTS.SIDEBAR_MIN_WIDTH, width)
            ),
          },
        })),

      openSettings: () =>
        set((state) => ({
          dialogs: { ...state.dialogs, settingsOpen: true },
        })),

      closeSettings: () =>
        set((state) => ({
          dialogs: { ...state.dialogs, settingsOpen: false },
        })),

      openConfirmDelete: (targetId) =>
        set((state) => ({
          dialogs: {
            ...state.dialogs,
            confirmDeleteOpen: true,
            deleteTargetId: targetId,
          },
        })),

      closeConfirmDelete: () =>
        set((state) => ({
          dialogs: {
            ...state.dialogs,
            confirmDeleteOpen: false,
            deleteTargetId: null,
          },
        })),

      addToast: (toast) =>
        set((state) => ({
          toasts: [
            ...state.toasts,
            { ...toast, id: generateId(), duration: toast.duration || 5000 },
          ],
        })),

      removeToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),

      clearToasts: () => set({ toasts: [] }),

      setIsMobile: (isMobile) => set({ isMobile }),
    }),
    {
      name: STORAGE_KEYS.SIDEBAR_STATE,
      partialize: (state) => ({
        sidebar: state.sidebar,
      }),
    }
  )
);
