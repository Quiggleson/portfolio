// One shared, frame-throttled scroll listener for the page's scroll container (#scroll-root in
// app/layout.tsx). Scroll-driven components subscribe here instead of each adding their own.

/**
 * Where a scene's content rests on screen, as a fraction of the viewport from the top.
 * 0.5 would be dead center; a little above reads more naturally. Scenes pin their text here.
 */
export const READING_LINE = 0.4;

export interface ScrollState {
    /** scrollTop of the container. */
    top: number;
    /** Visible height of the container. */
    height: number;
    /** Top of the container relative to the viewport (it sits below the nav). */
    rootTop: number;
    /** 0 at the top of the page, 1 at the bottom. */
    progress: number;
}

type Listener = (state: ScrollState) => void;

const listeners = new Set<Listener>();
let root: HTMLElement | null = null;
let frame = 0;

function read(): ScrollState {
    if (!root) return { top: 0, height: window.innerHeight, rootTop: 0, progress: 0 };
    const max = root.scrollHeight - root.clientHeight;
    return {
        top: root.scrollTop,
        height: root.clientHeight,
        rootTop: root.getBoundingClientRect().top,
        progress: max > 0 ? Math.min(1, Math.max(0, root.scrollTop / max)) : 0,
    };
}

function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
        frame = 0;
        const state = read();
        listeners.forEach((l) => l(state));
    });
}

export function subscribeScroll(listener: Listener): () => void {
    if (!root) {
        root = document.getElementById('scroll-root');
        root?.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
    }
    listeners.add(listener);
    listener(read());
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
            root?.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            root = null;
        }
    };
}

export function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface StoryState {
    /** Number of scenes on the page. */
    count: number;
    /** The scene whose stretch of the page you're in. */
    index: number;
    /** 0 to 1 through that scene's pinned stretch (where its text holds still). */
    hold: number;
    /** 0 to 1 through the hand-off to the next scene, after the pinned stretch ends. */
    transition: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Where the reader is in the sequence of [data-scene] sections inside #scroll-root. */
export function readStory(): StoryState {
    const root = document.getElementById('scroll-root');
    const scenes = root ? [...root.querySelectorAll<HTMLElement>('[data-scene]')] : [];
    const state: StoryState = { count: scenes.length, index: 0, hold: 0, transition: 0 };
    if (!root || scenes.length === 0) return state;
    const viewport = root.clientHeight;
    const rootTop = root.getBoundingClientRect().top;
    for (let i = 0; i < scenes.length; i++) {
        const r = scenes[i].getBoundingClientRect();
        const scrolledIn = rootTop - r.top;
        if (scrolledIn < 0) break;
        const pinned = Math.max(1, r.height - viewport);
        state.index = i;
        state.hold = clamp01(scrolledIn / pinned);
        state.transition = i < scenes.length - 1 ? clamp01((scrolledIn - pinned) / viewport) : 0;
    }
    return state;
}
