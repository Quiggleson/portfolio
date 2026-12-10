'use client';

import { ReactNode, useEffect, useRef } from "react";
import { READING_LINE, sceneTextCenter, subscribeScroll } from "./scroll-root";

// One idea on the home page's stage. Scrolling is native and nothing is pinned: each scene fills
// the screen and moves exactly with the scroll, with its text centered on the reading line (a bit
// above the middle) when the scene is in place. The text is fully visible near the reading line and
// fades out as it moves away, so only one scene reads at a time. The Stage marks each scene as
// you reach it (a node lands on the climbing graph).

const HOLD = 0.1;   // within ±10% of the screen from the reading line: fully visible
const FADE = 0.42;  // beyond ±42%: fully hidden
const VIEW = '(100dvh - 3.5rem)'; // the scroll container's height (screen minus the nav)

const smoothstep = (t: number) => t * t * (3 - 2 * t);

interface SceneProps {
    children: ReactNode;
    /** Short name of the scene ("Things I've built"), shown above it. */
    label?: string;
    /** Pinned to the bottom of the screen and fading with the scene, e.g. a "scroll" cue. */
    hint?: ReactNode;
}

export default function Scene({ children, label, hint }: SceneProps) {
    const sectionRef = useRef<HTMLElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const hintRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        return subscribeScroll(({ height: view, rootTop }) => {
            const section = sectionRef.current;
            const content = contentRef.current;
            if (!section || !content) return;
            // Distance of the scene's text center from the reading line, in screens.
            const d = (sceneTextCenter(section.getBoundingClientRect(), rootTop, view) - READING_LINE * view) / view;
            const t = Math.min(1, Math.max(0, (Math.abs(d) - HOLD) / (FADE - HOLD)));
            const opacity = 1 - smoothstep(t);
            // Fully faded text doesn't catch clicks (so it never blocks the graph's nodes).
            const pointer = opacity < 0.05 ? 'none' : '';
            content.style.opacity = String(opacity);
            content.style.pointerEvents = pointer;
            if (hintRef.current) {
                hintRef.current.style.opacity = String(opacity);
                hintRef.current.style.pointerEvents = pointer;
            }
        });
    }, []);

    return (
        <section
            ref={sectionRef}
            data-scene
            data-scene-label={label}
            className="relative flex flex-col px-6"
            // Padding below moves the text's center up from the middle to the reading line.
            // "safe center": a scene taller than the screen starts at the top instead of being cut off.
            style={{ minHeight: `calc${VIEW}`, paddingBottom: `calc(${1 - 2 * READING_LINE} * ${VIEW})`, justifyContent: 'safe center' }}
        >
            <div ref={contentRef} className="mx-auto w-full max-w-2xl text-center will-change-[opacity]">
                {label && <p className="mb-6 text-lg text-muted-foreground">{label}</p>}
                {children}
            </div>
            {hint && <div ref={hintRef} className="absolute inset-x-0 bottom-10 flex justify-center">{hint}</div>}
        </section>
    );
}
