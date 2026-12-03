import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import { cn } from '../lib/utils';
import { useTheme } from '../contexts/ThemeContext';
import { THEMES, getTheme } from '../lib/themes';

/**
 * Theme control shared by the marketing site and both portals.
 * Options are real: selecting one repaints the whole interface and persists.
 */
export function ThemeMenu({ align = 'right', tone = 'light' }: { align?: 'left' | 'right'; tone?: 'light' | 'panel' }) {
  const { selection, setTheme, setAppearance } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeTheme = getTheme(selection.themeId);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
          tone === 'panel'
            ? 'text-white/80 hover:bg-white/10 hover:text-white'
            : 'border border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink',
        )}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Appearance: ${activeTheme.name}, ${selection.appearance} mode`}
      >
        <Palette className="h-4 w-4" aria-hidden />
        <span className="hidden sm:inline">{activeTheme.name}</span>
        <span
          className="h-3 w-3 rounded-full ring-1 ring-black/10"
          style={{ backgroundColor: activeTheme.swatches[0] }}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          className={cn(
            'absolute z-50 mt-2 w-[19rem] overflow-hidden rounded-2xl border border-line bg-surface p-4 shadow-lift',
            align === 'right' ? 'right-0' : 'left-0',
          )}
          role="dialog"
          aria-label="Theme settings"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">Appearance</p>
            <div className="flex rounded-lg border border-line bg-canvas-soft p-0.5">
              <button
                type="button"
                onClick={() => setAppearance('light')}
                aria-pressed={selection.appearance === 'light'}
                className={cn(
                  'flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition',
                  selection.appearance === 'light' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink',
                )}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden /> Light
              </button>
              <button
                type="button"
                onClick={() => setAppearance('dark')}
                aria-pressed={selection.appearance === 'dark'}
                className={cn(
                  'flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition',
                  selection.appearance === 'dark' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink',
                )}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden /> Dark
              </button>
            </div>
          </div>

          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">Theme</p>
          <ul className="mt-2 space-y-1.5" role="listbox" aria-label="Color theme">
            {THEMES.map((theme) => {
              const selected = theme.id === selection.themeId;
              return (
                <li key={theme.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => setTheme(theme.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl border px-2.5 py-2 text-left transition',
                      selected
                        ? 'border-brand-400 bg-brand-50/70'
                        : 'border-transparent hover:border-line hover:bg-canvas-soft',
                    )}
                  >
                    <span className="flex shrink-0 -space-x-1.5" aria-hidden>
                      {theme.swatches.map((swatch) => (
                        <span
                          key={swatch}
                          className="h-6 w-6 rounded-full ring-2 ring-surface"
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-ink">{theme.name}</span>
                      <span className="block truncate text-[11px] text-ink-subtle">{theme.description}</span>
                    </span>
                    {selected ? <Check className="h-4 w-4 shrink-0 text-brand-600" aria-hidden /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 border-t border-line pt-2.5 text-[11px] leading-relaxed text-ink-subtle">
            Themes are stored with your other preferences in this browser.
          </p>
        </div>
      ) : null}
    </div>
  );
}
