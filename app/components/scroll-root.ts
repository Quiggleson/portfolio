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

/**
 * Where a scene's text is centered, relative to the top of the scroll container. Scenes pad their
 * bottom by (1 - 2 * READING_LINE) of the screen, so a screen-tall scene centers its text on the
 * reading line once its top reaches the top of the container.
 */
export function sceneTextCenter(rect: DOMRect, rootTop: number, view: number): number {
    return rect.top - rootTop + (rect.height - (1 - 2 * READING_LINE) * view) / 2;
}

/**
 * Where the reader is among the [data-scene] sections inside #scroll-root, as one number:
 * 2 means the third scene sits exactly on the reading line, 2.5 means halfway from it to the next.
 */
export function readScenePosition(): number {
    const root = document.getElementById('scroll-root');
    const scenes = root ? [...root.querySelectorAll<HTMLElement>('[data-scene]')] : [];
    if (!root || scenes.length === 0) return 0;
    const rootTop = root.getBoundingClientRect().top;
    const view = root.clientHeight;
    const line = READING_LINE * view;
    // Where each scene's text center is, relative to the top of the scroll container.
    const anchors = scenes.map((el) => sceneTextCenter(el.getBoundingClientRect(), rootTop, view));
    if (anchors[0] >= line) return 0;
    for (let i = 0; i < anchors.length - 1; i++) {
        if (anchors[i + 1] > line) return i + (line - anchors[i]) / (anchors[i + 1] - anchors[i]);
    }
    return anchors.length - 1;
}

/** Smoothly scrolls #scroll-root so scene `index` sits on the reading line (the first scene: the top). */
export function scrollToScene(index: number) {
    const root = document.getElementById('scroll-root');
    const scene = root?.querySelectorAll<HTMLElement>('[data-scene]')[index];
    if (!root || !scene) return;
    const view = root.clientHeight;
    const top = index === 0
        ? 0
        : root.scrollTop + sceneTextCenter(scene.getBoundingClientRect(), root.getBoundingClientRect().top, view) - READING_LINE * view;
    root.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}
