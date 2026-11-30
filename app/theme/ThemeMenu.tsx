'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { THEME_STORAGE_KEY, ThemeId, ThemePreference, isThemeId, themes } from './themes';

function systemTheme(): ThemeId {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readPreference(): ThemePreference {
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        return isThemeId(stored) ? stored : 'system';
    } catch {
        return 'system';
    }
}

function apply(pref: ThemePreference) {
    document.documentElement.setAttribute('data-theme', pref === 'system' ? systemTheme() : pref);
}

// The saved preference lives in localStorage; React reads it as an external store
// (server render and first paint use 'system'; the head script has already applied the real theme).
const listeners = new Set<() => void>();
function subscribe(onChange: () => void) {
    listeners.add(onChange);
    window.addEventListener('storage', onChange); // other tabs
    return () => {
        listeners.delete(onChange);
        window.removeEventListener('storage', onChange);
    };
}

const options: { id: ThemePreference; label: string }[] = [
    { id: 'system', label: 'System' },
    ...themes.map((t) => ({ id: t.id as ThemePreference, label: t.label })),
];

export default function ThemeMenu() {
    const pref = useSyncExternalStore(subscribe, readPreference, () => 'system' as ThemePreference);
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    // Follow OS changes while on 'system'.
    useEffect(() => {
        if (pref !== 'system') return;
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => apply('system');
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, [pref]);

    // Close on outside click / Escape.
    useEffect(() => {
        if (!open) return;
        const onDown = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('pointerdown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    function choose(next: ThemePreference) {
        setOpen(false);
        try {
            if (next === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
            else localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
            // Storage unavailable: the choice still applies for this page view.
        }
        apply(next);
        listeners.forEach((l) => l());
    }

    return (
        <div ref={rootRef} className="relative">
            <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="Change theme"
                onClick={() => setOpen((o) => !o)}
                className="grid size-9 place-items-center rounded p-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                <ThemeIcon pref={pref} />
            </button>
            {open && (
                <div
                    role="menu"
                    className="absolute right-0 top-11 z-50 min-w-32 border border-border bg-surface text-surface-foreground"
                >
                    {options.map((o) => (
                        <button
                            key={o.id}
                            role="menuitemradio"
                            aria-checked={pref === o.id}
                            onClick={() => choose(o.id)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted"
                        >
                            <ThemeIcon pref={o.id} />
                            <span className="flex-1">{o.label}</span>
                            {pref === o.id && <span aria-hidden>✓</span>}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

function ThemeIcon({ pref }: { pref: ThemePreference }) {
    const common = {
        width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
    };
    if (pref === 'system') {
        return (
            <svg {...common}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>
        );
    }
    if (pref === 'dark') {
        return <svg {...common}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>;
    }
    return (
        <svg {...common}>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
    );
}
