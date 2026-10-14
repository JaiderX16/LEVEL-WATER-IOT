import { useCallback, useEffect, useState } from 'react';

/**
 * Memoria Spot UI — light/dark theme hook (React).
 *
 * Backed by the `dark` class on <html>. Follows OS preference until the user
 * explicitly toggles, saved under 'memoria-theme'.
 */
const STORAGE_KEY = 'memoria-theme';
const THEME_COLOR = { light: '#c8c8cd', dark: '#0a0a0c' };

function readTheme() {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function applyTheme(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLOR[theme]);
}

export function useTheme() {
  const [theme, setThemeState] = useState(readTheme);

  useEffect(() => {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      // storage blocked: just follow the OS
    }

    if (saved === 'light' || saved === 'dark') {
      applyTheme(saved);
      setThemeState(saved);
      return;
    }

    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e) => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return; // user explicitly chose since mount
      } catch {
        // storage blocked
      }
      const next = e.matches ? 'light' : 'dark';
      applyTheme(next);
      setThemeState(next);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setTheme = useCallback((next) => {
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked: session only
    }
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(readTheme() === 'dark' ? 'light' : 'dark');
  }, [setTheme]);

  return { theme, setTheme, toggleTheme };
}
