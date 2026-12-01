'use client';

import { ReactNode, useEffect, useRef } from "react";
import { READING_LINE, prefersReducedMotion, subscribeScroll } from "./scroll-root";

// One idea on the home page's stage. Each scene fills the screen; its content rises slightly and
// fades in as it reaches the reading line (a bit above the middle of the viewport), holds there,
// then fades out drifting upward.
// Only one scene is fully visible at a time, so the reader's eye always knows where to go.

const HOLD = 0.1;   // within ±10% of the viewport from the reading line: fully visible
const FADE = 0.42;  // beyond ±42%: fully hidden
const DRIFT = 90;   // px of extra vertical travel per viewport of distance

function smoothstep(t: number) {
    return t * t * (3 - 2 * t);
}

interface SceneProps {
    children: ReactNode;
    /** Pinned to the bottom of the screen and fading with the scene, e.g. a "scroll" cue. */
    hint?: ReactNode;
    className?: string;
}

export default function Scene({ children, hint, className = '' }: SceneProps) {
    const ref = useRef<HTMLDivElement>(null);
    const hintRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const reduced = prefersReducedMotion();
        return subscribeScroll(({ height, rootTop }) => {
            const el = ref.current;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            // Signed distance of this scene's center from the reading line, in viewports.
            const d = (rect.top + rect.height / 2 - (rootTop + READING_LINE * height)) / height;
            const t = Math.min(1, Math.max(0, (Math.abs(d) - HOLD) / (FADE - HOLD)));
            const opacity = String(1 - smoothstep(t));
            el.style.opacity = opacity;
            if (hintRef.current) hintRef.current.style.opacity = opacity;
            el.style.transform = reduced ? '' : `translate3d(0, ${(d * DRIFT).toFixed(1)}px, 0)`;
        });
    }, []);

    return (
        <section data-scene className={`relative flex min-h-[calc(100dvh-3.5rem)] items-center justify-center px-6 ${className}`}>
            <div ref={ref} className="w-full max-w-2xl text-center will-change-[opacity,transform]">
                {children}
            </div>
            {hint && <div ref={hintRef} className="absolute inset-x-0 bottom-10 flex justify-center">{hint}</div>}
        </section>
    );
}
