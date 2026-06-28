"use client";

import * as React from "react";
import { useUIStore } from "@/store/ui-store";
import { useSettingsStore } from "@/store/settings-store";
import { useModelStore } from "@/store/model-store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Theme, GlassmorphismIntensity } from "@/types/settings";
import { useTheme } from "@/hooks/use-theme";

export function SettingsDialog() {
  const { dialogs, closeSettings } = useUIStore();
  const settings = useSettingsStore();
  const { models, selectedModel, setSelectedModel } = useModelStore();
  const { theme, setTheme } = useTheme();

  return (
    <Dialog open={dialogs.settingsOpen} onOpenChange={closeSettings}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="general" className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="api">API</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
          </TabsList>

          {/* General Tab */}
          <TabsContent value="general" className="space-y-4">
            {/* Model Selection */}
            <div className="space-y-2">
              <Label>Default Model</Label>
              <Select value={selectedModel || ""} onValueChange={setSelectedModel}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  {models.map((model) => (
                    <SelectItem key={model.id} value={model.id}>
                      {model.id}
                    </SelectItem>
                  ))}
                  {models.length === 0 && (
                    <SelectItem value="no-models" disabled>
                      No models available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Streaming Toggle */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Streaming</Label>
                <p className="text-xs text-muted-foreground">
                  Enable streaming responses
                </p>
              </div>
              <Switch
                checked={settings.streaming}
                onCheckedChange={(checked) =>
                  settings.setStreaming(checked)
                }
              />
            </div>

            {/* Temperature */}
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Temperature</Label>
                <span className="text-sm text-muted-foreground">
                  {settings.temperature}
                </span>
              </div>
              <Slider
                value={[settings.temperature]}
                onValueChange={(value) =>
                  settings.setTemperature((value as number[])[0])
                }
                min={0}
                max={2}
              />
              <p className="text-xs text-muted-foreground">
                Lower values make responses more focused and deterministic
              </p>
            </div>

            {/* Max Tokens */}
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Max Tokens</Label>
                <span className="text-sm text-muted-foreground">
                  {settings.maxTokens}
                </span>
              </div>
              <Slider
                value={[settings.maxTokens]}
                onValueChange={(value) =>
                  settings.setMaxTokens((value as number[])[0])
                }
                min={256}
                max={8192}
              />
            </div>
          </TabsContent>

          {/* API Tab */}
          <TabsContent value="api" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="api-url">API URL</Label>
              <Input
                id="api-url"
                placeholder="https://your-api.execute-api..."
                value={settings.apiUrl}
                onChange={(e) => settings.setApiUrl(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Your AWS Lambda API Gateway endpoint
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="api-key">API Key</Label>
              <Input
                id="api-key"
                type="password"
                placeholder="sk-..."
                value={settings.apiKey}
                onChange={(e) => settings.setApiKey(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Your API key will be sent in the Authorization header
              </p>
            </div>

            <Button
              variant="outline"
              onClick={() => {
                settings.resetSettings();
              }}
            >
              Reset to Defaults
            </Button>
          </TabsContent>

          {/* Appearance Tab */}
          <TabsContent value="appearance" className="space-y-4">
            {/* Theme */}
            <div className="space-y-2">
              <Label>Theme</Label>
              <Select
                value={theme}
                onValueChange={(value) => setTheme(value as Theme)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Glassmorphism */}
            <div className="space-y-2">
              <Label>Glassmorphism</Label>
              <Select
                value={settings.glassmorphismIntensity}
                onValueChange={(value) =>
                  settings.setGlassmorphismIntensity(
                    value as GlassmorphismIntensity
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
