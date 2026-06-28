export interface Model {
  id: string;
  name: string;
  description?: string;
  created: number;
  owned_by: string;
}

export interface ModelState {
  models: Model[];
  selectedModel: string | null;
  isLoading: boolean;
  error: string | null;
}
