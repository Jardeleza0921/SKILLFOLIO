import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  applyTheme,
  normaliseSelection,
  persistTheme,
  readStoredTheme,
  type Appearance,
  type ThemeSelection,
} from '../lib/themes';

interface ThemeContextValue {
  selection: ThemeSelection;
  setTheme: (themeId: string) => void;
  setAppearance: (appearance: Appearance) => void;
  toggleAppearance: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<ThemeSelection>(() => readStoredTheme());

  useEffect(() => {
    const applied = applyTheme(selection);
    persistTheme(applied);
  }, [selection]);

  const setTheme = useCallback((themeId: string) => {
    setSelection((current) => normaliseSelection({ ...current, themeId }));
  }, []);

  const setAppearance = useCallback((appearance: Appearance) => {
    setSelection((current) => normaliseSelection({ ...current, appearance }));
  }, []);

  const toggleAppearance = useCallback(() => {
    setSelection((current) => ({ ...current, appearance: current.appearance === 'light' ? 'dark' : 'light' }));
  }, []);

  const value = useMemo(
    () => ({ selection, setTheme, setAppearance, toggleAppearance }),
    [selection, setTheme, setAppearance, toggleAppearance],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
