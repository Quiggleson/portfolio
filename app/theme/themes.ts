// Theme registry.
//
// To add a theme:
//   1. Add an entry here (id, label, and whether it's a light or dark scheme).
//   2. Add a matching `[data-theme="<id>"]` block of tokens in app/globals.css.
// Components only ever use the semantic Tailwind colors (bg-surface, text-primary, ...),
// so nothing else needs to change.

export const themes = [
    { id: 'light', label: 'Light', scheme: 'light' },
    { id: 'dark', label: 'Dark', scheme: 'dark' },
] as const;

export type ThemeId = (typeof themes)[number]['id'];

// What the user picked. 'system' follows the OS light/dark preference.
export type ThemePreference = ThemeId | 'system';

export const THEME_STORAGE_KEY = 'theme';

export function isThemeId(value: unknown): value is ThemeId {
    return themes.some((t) => t.id === value);
}

// Inlined into <head> so the theme is applied before first paint (no flash of the wrong theme).
// Kept dependency-free and wrapped in try/catch: storage can throw in private windows.
export const themeInitScript = `(function(){try{
var ids=${JSON.stringify(themes.map((t) => t.id))};
var t=null;try{t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}
if(ids.indexOf(t)<0){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
document.documentElement.setAttribute('data-theme',t);
}catch(e){}})();`;
