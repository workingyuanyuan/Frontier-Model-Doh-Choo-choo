'use client';

import { useEffect, useLayoutEffect, useState } from 'react';

import { SectionNav } from './section-nav';

/** The reader's choice; `auto` follows the device's light or dark setting. */
export type ThemeId = 'light' | 'dark' | 'auto';

const THEME_STORAGE_KEY = 'fm-dcc-theme';
const THEME_IDS: ThemeId[] = ['light', 'dark', 'auto'];
const DARK_QUERY = '(prefers-color-scheme: dark)';

const isThemeId = (value: string | null): value is ThemeId =>
  value !== null && THEME_IDS.includes(value as ThemeId);

/** `data-theme` only ever holds the theme on screen, never `auto`. */
const applyTheme = (theme: ThemeId) => {
  const shown =
    theme === 'auto'
      ? window.matchMedia(DARK_QUERY).matches
        ? 'dark'
        : 'light'
      : theme;
  document.documentElement.setAttribute('data-theme', shown);
};

function ThemeIcon({ theme }: { theme: ThemeId }) {
  if (theme === 'light') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="3.25" />
        <path d="M12 2.5v2.25M12 19.25v2.25M2.5 12h2.25M19.25 12h2.25M5.28 5.28l1.59 1.59M17.13 17.13l1.59 1.59M18.72 5.28l-1.59 1.59M6.87 17.13l-1.59 1.59" />
      </svg>
    );
  }

  if (theme === 'auto') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.25" />
        <path d="M12 3.75a8.25 8.25 0 0 1 0 16.5Z" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19.7 15.3A8 8 0 0 1 8.7 4.3 8.25 8.25 0 1 0 19.7 15.3Z" />
    </svg>
  );
}

export function VersionHeader({
  developerMode,
  onDeveloperModeChange,
}: {
  developerMode: boolean;
  onDeveloperModeChange: (enabled: boolean) => void;
}) {
  const [theme, setTheme] = useState<ThemeId>('light');

  useLayoutEffect(() => {
    let storedTheme: string | null = null;
    try {
      storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      // Storage may be unavailable in privacy-restricted contexts.
    }
    const initialTheme = isThemeId(storedTheme) ? storedTheme : 'light';
    applyTheme(initialTheme);
    setTheme(initialTheme);
  }, []);

  // The device can change while the page is open, at sunset for example.
  useEffect(() => {
    if (theme !== 'auto') return;
    const query = window.matchMedia(DARK_QUERY);
    const follow = () => applyTheme('auto');
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, [theme]);

  const selectTheme = (nextTheme: ThemeId) => {
    applyTheme(nextTheme);
    setTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // The active theme still applies for this page session.
    }
  };

  return (
    <header className="site-header dashboard-header">
      <div>
        <a className="brand" href="#top">
          <span className="brand-mark" aria-hidden="true" />
          <span>
            <strong>FM-DCC</strong> <small>Frontier Model Doh Choo-choo</small>
          </span>
        </a>
      </div>
      <SectionNav />
      <div className="header-controls">
        <div className="theme-switcher" role="group" aria-label="Theme">
          {THEME_IDS.map((themeId) => (
            <button
              key={themeId}
              type="button"
              className={`theme-option theme-option-${themeId}`}
              aria-label={`${themeId[0]!.toUpperCase()}${themeId.slice(1)} theme`}
              aria-pressed={theme === themeId}
              title={`${themeId[0]!.toUpperCase()}${themeId.slice(1)} theme`}
              onClick={() => selectTheme(themeId)}
            >
              <ThemeIcon theme={themeId} />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="developer-mode-switch"
          role="switch"
          aria-label="Developer mode"
          aria-checked={developerMode}
          title={
            developerMode ? 'Hide excluded models' : 'Show excluded models'
          }
          onClick={() => onDeveloperModeChange(!developerMode)}
        >
          <span className="developer-mode-switch-knob" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
