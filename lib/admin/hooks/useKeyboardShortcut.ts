'use client';

import { useEffect } from 'react';

export function useKeyboardShortcut(key: string, callback: () => void, modifiers?: { ctrl?: boolean; meta?: boolean; shift?: boolean; alt?: boolean }) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const matchMod =
        (modifiers?.ctrl === !!e.ctrlKey) &&
        (modifiers?.meta === !!e.metaKey) &&
        (modifiers?.shift === !!e.shiftKey) &&
        (modifiers?.alt === !!e.altKey);
        
      if (e.key.toLowerCase() === key.toLowerCase() && (!modifiers || matchMod)) {
        e.preventDefault();
        callback();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, callback, modifiers]);
}
