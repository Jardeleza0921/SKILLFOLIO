import { describe, expect, it } from 'vitest';
import { THEMES, buildThemeTokens, normaliseSelection, DEFAULT_THEME } from '../src/lib/themes';

const parse = (channels: string) => channels.split(' ').map(Number);

function luminance(channels: string): number {
  const [r, g, b] = parse(channels).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('PROFUMES theme engine', () => {
  it('ships five distinct complete themes', () => {
    expect(THEMES).toHaveLength(5);
    expect(new Set(THEMES.map((theme) => theme.id)).size).toBe(5);
    for (const theme of THEMES) {
      expect(theme.swatches).toHaveLength(3);
      expect(theme.accent).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('derives a full accent scale for both appearances', () => {
    for (const theme of THEMES) {
      for (const appearance of ['light', 'dark'] as const) {
        const tokens = buildThemeTokens(theme, appearance);
        expect(Object.keys(tokens.brand)).toHaveLength(10);
        expect(Object.keys(tokens.teal)).toHaveLength(10);
        expect(tokens.semantic['--c-surface']).toMatch(/^\d+ \d+ \d+$/);
      }
    }
  });

  it('keeps text readable against surfaces in every theme and appearance', () => {
    for (const theme of THEMES) {
      for (const appearance of ['light', 'dark'] as const) {
        const { semantic } = buildThemeTokens(theme, appearance);
        expect(contrast(semantic['--c-ink'], semantic['--c-surface'])).toBeGreaterThan(7);
        expect(contrast(semantic['--c-ink-muted'], semantic['--c-surface'])).toBeGreaterThan(4.5);
      }
    }
  });

  it('makes dark surfaces genuinely dark and light surfaces light', () => {
    for (const theme of THEMES) {
      const light = buildThemeTokens(theme, 'light').semantic;
      const dark = buildThemeTokens(theme, 'dark').semantic;
      expect(luminance(light['--c-surface'])).toBeGreaterThan(0.8);
      expect(luminance(dark['--c-surface'])).toBeLessThan(0.08);
      expect(luminance(dark['--c-ink'])).toBeGreaterThan(0.6);
    }
  });

  it('normalises unknown selections to valid persisted values', () => {
    const result = normaliseSelection({ themeId: 'not-a-theme', appearance: 'purple' as never });
    expect(result).toEqual({ themeId: DEFAULT_THEME.themeId, appearance: 'light' });
    expect(normaliseSelection({ themeId: 'harbor', appearance: 'dark' })).toEqual({ themeId: 'harbor', appearance: 'dark' });
  });
});
