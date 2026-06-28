"use client";

import * as React from "react";
import { useModelStore } from "@/store/model-store";
import { useSettingsStore } from "@/store/settings-store";
import { useModels } from "@/hooks/use-models";
import { useUIStore } from "@/store/ui-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Cpu, ChevronDown, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModelSelectorProps {
  className?: string;
  variant?: "select" | "dropdown";
}

export function ModelSelector({
  className,
  variant = "dropdown",
}: ModelSelectorProps) {
  const { models, selectedModel, setSelectedModel, isLoading, error } =
    useModelStore();
  const { openSettings } = useUIStore();

  // Fetch models on mount
  useModels();

  const selectedModelName =
    models.find((m) => m.id === selectedModel)?.name ||
    selectedModel ||
    "Select model";

  if (variant === "select") {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <Cpu className="h-4 w-4 text-muted-foreground" />
        <Select value={selectedModel || ""} onValueChange={setSelectedModel}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Select a model" />
          </SelectTrigger>
          <SelectContent>
            {isLoading ? (
              <SelectItem value="loading" disabled>
                Loading models...
              </SelectItem>
            ) : error ? (
              <SelectItem value="error" disabled>
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-4 w-4" />
                  Error loading models
                </div>
              </SelectItem>
            ) : models.length === 0 ? (
              <SelectItem value="no-models" disabled>
                No models available
              </SelectItem>
            ) : (
              models.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  {model.id}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
          "hover:bg-accent hover:text-accent-foreground",
          "data-[state=open]:bg-accent",
          isLoading && "opacity-50 pointer-events-none",
          className
        )}
      >
        <Cpu className="h-4 w-4" />
        <span className="max-w-[150px] truncate">{selectedModelName}</span>
        <ChevronDown className="h-3 w-3 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[250px]">
        {isLoading ? (
          <div className="px-2 py-3 text-sm text-muted-foreground">
            Loading models...
          </div>
        ) : error ? (
          <>
            <div className="px-2 py-3 text-sm text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
            <DropdownMenuItem onClick={openSettings}>
              Configure API
            </DropdownMenuItem>
          </>
        ) : models.length === 0 ? (
          <div className="px-2 py-3 text-sm text-muted-foreground">
            No models available
          </div>
        ) : (
          models.map((model) => (
            <DropdownMenuItem
              key={model.id}
              className={cn(
                "cursor-pointer",
                selectedModel === model.id && "bg-accent"
              )}
              onClick={() => setSelectedModel(model.id)}
            >
              <div className="flex flex-col">
                <span className="font-medium">{model.name || model.id}</span>
                {model.description && (
                  <span className="text-xs text-muted-foreground truncate">
                    {model.description}
                  </span>
                )}
              </div>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
