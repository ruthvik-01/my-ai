import { create } from "zustand";
import { Model, ModelState } from "@/types/models";

interface ModelActions {
  setModels: (models: Model[]) => void;
  setSelectedModel: (modelId: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useModelStore = create<ModelState & ModelActions>((set, get) => ({
  models: [],
  selectedModel: null,
  isLoading: false,
  error: null,

  setModels: (models) => {
    const formattedModels = models.map((m) => ({
      ...m,
      name: m.id.includes("/")
        ? m.id.split("/").pop() || m.id
        : m.id.includes(".")
        ? m.id.split(".").pop() || m.id
        : m.id,
    }));
    set({ models: formattedModels });

    // Auto-select first model if none selected
    const { selectedModel } = get();
    if (!selectedModel && formattedModels.length > 0) {
      set({ selectedModel: formattedModels[0].id });
    }
  },

  setSelectedModel: (modelId) => set({ selectedModel: modelId }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));
