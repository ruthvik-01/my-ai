"use client";

import { useEffect, useCallback } from "react";

type KeyHandler = (event: KeyboardEvent) => void | false;

interface HotkeyMap {
  [key: string]: KeyHandler;
}

export function useHotkeys(hotkeys: HotkeyMap, enabled = true) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const keyCombo = [
        event.metaKey ? "Meta" : "",
        event.ctrlKey ? "Ctrl" : "",
        event.altKey ? "Alt" : "",
        event.shiftKey ? "Shift" : "",
        event.key,
      ]
        .filter(Boolean)
        .join("+");

      const handler = hotkeys[keyCombo];
      if (handler) {
        const result = handler(event);
        if (result !== false) {
          event.preventDefault();
          event.stopPropagation();
        }
      }
    },
    [hotkeys]
  );

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown, enabled]);
}

export function useEscape(handler: () => void, enabled = true) {
  useHotkeys({ Escape: () => handler() }, enabled);
}

export function useCmdK(handler: () => void, enabled = true) {
  useHotkeys({ "Meta+k": () => handler(), "Ctrl+k": () => handler() }, enabled);
}
