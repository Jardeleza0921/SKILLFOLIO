/**
 * PROFUMES theme engine.
 *
 * Each theme is a complete palette: a primary accent, a secondary accent and a
 * deep panel colour. Full 50–900 scales are derived from those anchors, then
 * mapped onto CSS custom properties that Tailwind consumes. Semantic tokens
 * (surface, ink, line, strong) keep surfaces and text readable in both light and
 * dark appearances without touching individual pages.
 */

export type Appearance = 'light' | 'dark';

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  accent: string;
  secondary: string;
  panel: string;
  /** Preview swatch order for the picker. */
  swatches: [string, string, string];
}

export interface ThemeSelection {
  themeId: string;
  appearance: Appearance;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'aurora',
    name: 'Aurora',
    description: 'Indigo and teal. Calm, academic, precise.',
    accent: '#4f46e5',
    secondary: '#0d9488',
    panel: '#0b1020',
    swatches: ['#4f46e5', '#0d9488', '#f6f8fc'],
  },
  {
    id: 'atelier',
    name: 'Atelier',
    description: 'Terracotta and ochre. Editorial and warm.',
    accent: '#b4532a',
    secondary: '#a97a1f',
    panel: '#1a1109',
    swatches: ['#b4532a', '#a97a1f', '#faf7f3'],
  },
  {
    id: 'verdant',
    name: 'Verdant',
    description: 'Forest and moss. Grounded and professional.',
    accent: '#1c6b4f',
    secondary: '#5f8f3b',
    panel: '#08160f',
    swatches: ['#1c6b4f', '#5f8f3b', '#f5f8f5'],
  },
  {
    id: 'harbor',
    name: 'Harbor',
    description: 'Ocean blue and amber. Structured and confident.',
    accent: '#0f6289',
    secondary: '#b4791a',
    panel: '#07131c',
    swatches: ['#0f6289', '#b4791a', '#f4f8fa'],
  },
  {
    id: 'rosewood',
    name: 'Rosewood',
    description: 'Deep rose and violet. Distinctive but restrained.',
    accent: '#a01f56',
    secondary: '#6d4bc4',
    panel: '#150a11',
    swatches: ['#a01f56', '#6d4bc4', '#faf6f8'],
  },
];

export const DEFAULT_THEME: ThemeSelection = { themeId: 'aurora', appearance: 'light' };
export const THEME_STORAGE_KEY = 'profumes.theme.v1';

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((char) => char + char).join('') : value;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: Rgb): string {
  const channel = (value: number) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function mix(from: string, to: string, weight: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex([a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]);
}

function tint(hex: string, weight: number): string {
  return mix(hex, '#ffffff', weight);
}

function shade(hex: string, weight: number): string {
  return mix(hex, '#000000', weight);
}

/** 50–900 scale used by Tailwind's brand/teal palettes. */
function lightScale(base: string): Record<string, string> {
  return {
    50: tint(base, 0.93),
    100: tint(base, 0.86),
    200: tint(base, 0.72),
    300: tint(base, 0.54),
    400: tint(base, 0.32),
    500: base,
    600: shade(base, 0.14),
    700: shade(base, 0.3),
    800: shade(base, 0.44),
    900: shade(base, 0.56),
  };
}

/** In dark appearance the scale inverts: 50 is a deep tint, 700+ is light text. */
function darkScale(base: string): Record<string, string> {
  return {
    50: mix(base, '#0b0f16', 0.84),
    100: mix(base, '#0b0f16', 0.7),
    200: mix(base, '#0b0f16', 0.46),
    300: mix(base, '#0b0f16', 0.22),
    400: mix(base, '#0b0f16', 0.06),
    500: tint(base, 0.1),
    600: tint(base, 0.22),
    700: tint(base, 0.38),
    800: tint(base, 0.52),
    900: tint(base, 0.66),
  };
}

function channels(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `${r} ${g} ${b}`;
}

export interface ThemeTokens {
  brand: Record<string, string>;
  teal: Record<string, string>;
  semantic: Record<string, string>;
}

export function buildThemeTokens(theme: ThemeDefinition, appearance: Appearance): ThemeTokens {
  const isDark = appearance === 'dark';
  const brand = isDark ? darkScale(theme.accent) : lightScale(theme.accent);
  const teal = isDark ? darkScale(theme.secondary) : lightScale(theme.secondary);

  const canvas = isDark ? '#0b0f16' : mix('#f7f9fc', theme.accent, 0.03);
  const surface = isDark ? mix('#121826', theme.accent, 0.04) : mix('#ffffff', theme.accent, 0.008);
  const canvasSoft = isDark ? mix('#182130', theme.accent, 0.05) : mix('#eef3f9', theme.accent, 0.035);
  const ink = isDark ? mix('#f2f6fc', theme.accent, 0.02) : mix('#111d2f', theme.accent, 0.03);
  const inkSoft = isDark ? mix('#d3dce9', theme.accent, 0.03) : mix('#2c3d53', theme.accent, 0.03);
  const inkMuted = isDark ? mix('#a4b2c6', theme.accent, 0.04) : mix('#5a6d85', theme.accent, 0.03);
  const inkSubtle = isDark ? mix('#7d8ca2', theme.accent, 0.04) : mix('#8596aa', theme.accent, 0.03);
  const line = isDark ? mix('#243044', theme.accent, 0.06) : mix('#e5ecf5', theme.accent, 0.05);
  const lineStrong = isDark ? mix('#324157', theme.accent, 0.08) : mix('#d2dfef', theme.accent, 0.06);
  const strong = isDark ? brand[600] : mix('#121f33', theme.accent, 0.05);
  const strongHover = isDark ? brand[500] : mix('#1d2e46', theme.accent, 0.05);

  const semantic: Record<string, string> = {
    '--c-surface': channels(surface),
    '--c-canvas': channels(canvas),
    '--c-canvas-soft': channels(canvasSoft),
    '--c-ink': channels(ink),
    '--c-ink-soft': channels(inkSoft),
    '--c-ink-muted': channels(inkMuted),
    '--c-ink-subtle': channels(inkSubtle),
    '--c-line': channels(line),
    '--c-line-strong': channels(lineStrong),
    '--c-strong': channels(strong),
    '--c-strong-hover': channels(strongHover),
    '--c-panel': channels(theme.panel),
    '--c-panel-soft': channels(mix(theme.panel, theme.accent, 0.16)),
    '--c-glow': channels(theme.accent),
    '--c-secondary-glow': channels(theme.secondary),
    '--shadow-rgb': channels(isDark ? '#000000' : mix(theme.panel, theme.accent, 0.2)),
    '--c-scheme': isDark ? 'dark' : 'light',
  };

  return { brand, teal, semantic };
}

export function applyTheme(selection: ThemeSelection): ThemeSelection {
  const theme = THEMES.find((entry) => entry.id === selection.themeId) ?? THEMES[0];
  const tokens = buildThemeTokens(theme, selection.appearance);
  const root = document.documentElement;

  for (const [step, value] of Object.entries(tokens.brand)) {
    root.style.setProperty(`--c-brand-${step}`, channels(value));
  }
  for (const [step, value] of Object.entries(tokens.teal)) {
    root.style.setProperty(`--c-teal-${step}`, channels(value));
  }
  for (const [name, value] of Object.entries(tokens.semantic)) {
    root.style.setProperty(name, value);
  }

  root.dataset.theme = theme.id;
  root.dataset.appearance = selection.appearance;
  root.style.colorScheme = selection.appearance;
  return { themeId: theme.id, appearance: selection.appearance };
}

export function readStoredTheme(): ThemeSelection {
  if (typeof localStorage === 'undefined') return DEFAULT_THEME;
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return mediaPreference();
    const parsed = JSON.parse(raw) as Partial<ThemeSelection>;
    return normaliseSelection(parsed);
  } catch {
    return mediaPreference();
  }
}

function mediaPreference(): ThemeSelection {
  if (typeof window === 'undefined' || !window.matchMedia) return DEFAULT_THEME;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return { ...DEFAULT_THEME, appearance: prefersDark ? 'dark' : 'light' };
}

export function normaliseSelection(selection: Partial<ThemeSelection>): ThemeSelection {
  const themeId = THEMES.some((theme) => theme.id === selection.themeId) ? (selection.themeId as string) : DEFAULT_THEME.themeId;
  const appearance: Appearance = selection.appearance === 'dark' ? 'dark' : 'light';
  return { themeId, appearance };
}

export function persistTheme(selection: ThemeSelection): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(selection));
  } catch {
    /* Storage may be unavailable (private mode); the theme still applies for this session. */
  }
}

export function getTheme(themeId: string): ThemeDefinition {
  return THEMES.find((theme) => theme.id === themeId) ?? THEMES[0];
}
