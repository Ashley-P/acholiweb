export type Theme = 'light' | 'dark';
const preferenceKey = 'acholiweb.theme';

export function storedTheme(): Theme | undefined {
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* System appearance is available without browser storage. */ }
}

export function setThemePreference(theme: Theme) {
  try { localStorage.setItem(preferenceKey, theme); }
  catch { /* Keep the current appearance even if storage is disabled. */ }
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0c1320' : '#0f357e');
}
