'use client';

import { useSyncExternalStore } from "react";

// Three experiments for how the home page marks the end of a section (all use native scrolling
// with pinned scenes). Pick one with ?scroll=<id> or the switcher shown on the dev site; the
// choice is remembered in this browser.

export const SCROLL_VARIANTS = [
    { id: 'light', label: 'Light' },
    { id: 'milestones', label: 'Milestones' },
    { id: 'chapters', label: 'Chapters' },
] as const;

export type ScrollVariant = (typeof SCROLL_VARIANTS)[number]['id'];

const DEFAULT: ScrollVariant = 'light';
const KEY = 'scroll-variant';
const listeners = new Set<() => void>();

const isVariant = (v: unknown): v is ScrollVariant => SCROLL_VARIANTS.some((x) => x.id === v);

function read(): ScrollVariant {
    try {
        const fromUrl = new URLSearchParams(window.location.search).get('scroll');
        if (isVariant(fromUrl)) return fromUrl;
        const stored = localStorage.getItem(KEY);
        if (isVariant(stored)) return stored;
    } catch {
        // Storage unavailable: fall through to the default.
    }
    return DEFAULT;
}

function subscribe(onChange: () => void) {
    listeners.add(onChange);
    return () => listeners.delete(onChange);
}

export function setScrollVariant(variant: ScrollVariant) {
    try {
        localStorage.setItem(KEY, variant);
        const url = new URL(window.location.href);
        url.searchParams.set('scroll', variant);
        window.history.replaceState(window.history.state, '', url);
    } catch {
        // Storage unavailable: the choice still applies for this page view.
    }
    listeners.forEach((l) => l());
}

export function useScrollVariant(): ScrollVariant {
    return useSyncExternalStore(subscribe, read, () => DEFAULT);
}

/** Small switcher for comparing the experiments; only rendered on the dev site and locally. */
export function ScrollVariantSwitcher() {
    const current = useScrollVariant();
    if (process.env.NEXT_PUBLIC_SITE_ENV !== 'dev' && process.env.NODE_ENV !== 'development') return null;
    return (
        <div className="fixed bottom-3 left-3 z-30 flex items-center gap-3 rounded bg-surface/90 px-3 py-2 text-sm text-surface-foreground">
            <span className="text-muted-foreground">Scroll idea</span>
            {SCROLL_VARIANTS.map((v, i) => (
                <button
                    key={v.id}
                    type="button"
                    onClick={() => setScrollVariant(v.id)}
                    aria-pressed={current === v.id}
                    className={current === v.id ? 'underline underline-offset-4' : 'text-muted-foreground hover:text-foreground'}
                >
                    {i + 1}. {v.label}
                </button>
            ))}
        </div>
    );
}
