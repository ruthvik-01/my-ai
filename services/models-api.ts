import { ModelsResponse, ModelInfo } from "@/types/api";
import { fetchWithRetry, buildApiUrl } from "./api-client";
import { API } from "@/lib/constants";

export async function fetchModels(
  apiUrl: string,
  apiKey: string
): Promise<ModelsResponse> {
  const url = buildApiUrl(apiUrl, API.ENDPOINTS.MODELS);

  const response = await fetchWithRetry(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
    },
  });

  return response.json();
}

export async function fetchModelsList(
  apiUrl: string,
  apiKey: string
): Promise<ModelInfo[]> {
  const response = await fetchModels(apiUrl, apiKey);
  return response.data;
}
