'use client';

import { ReactNode, useEffect, useRef } from "react";
import { READING_LINE, subscribeScroll } from "./scroll-root";
import { useScrollVariant } from "./scroll-variant";

// One idea on the home page's stage, using native scrolling (no scroll hijacking).
// Each scene is taller than the screen: its text rises into place, then stays pinned on the reading
// line (a bit above the middle) for most of a screen's worth of scrolling, then fades out as the
// next scene comes up. That pinned stretch means there's no exact spot to land on.
//
// How the end of a scene is marked depends on the scroll experiment (see scroll-variant.tsx):
// the Stage changes behind it ("light", "milestones"), or a chapter line with the next scene's
// label scrolls past ("chapters").

/** Extra screen-heights a scene stays pinned for. */
const PINNED = 0.9;
const VIEW = '(100dvh - 3.5rem)'; // the scroll container's height (screen minus the nav)

const smoothstep = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface SceneProps {
    children: ReactNode;
    /** Short name of the scene ("Things I've built"). Shown above it, or on the chapter line. */
    label?: string;
    /** Pinned to the bottom of the screen and fading with the scene, e.g. a "scroll" cue. */
    hint?: ReactNode;
}

export const sceneLabelClass = "mb-6 text-lg text-muted-foreground";

export default function Scene({ children, label, hint }: SceneProps) {
    const variant = useScrollVariant();
    const sectionRef = useRef<HTMLElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const hintRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        return subscribeScroll(({ height: view, rootTop }) => {
            const section = sectionRef.current;
            const content = contentRef.current;
            if (!section || !content) return;
            const r = section.getBoundingClientRect();
            const top = r.top - rootTop;            // > 0 while the scene is still coming up
            const release = top + r.height - view;   // < 0 once it's leaving
            const arriving = clamp01(1 - (top - 0.05 * view) / (0.5 * view));
            const leaving = clamp01(1 - (-release - 0.05 * view) / (0.5 * view));
            const opacity = String(smoothstep(Math.min(arriving, leaving)));
            content.style.opacity = opacity;
            if (hintRef.current) hintRef.current.style.opacity = opacity;
        });
    }, []);

    const chapters = variant === 'chapters';

    return (
        <section ref={sectionRef} data-scene className="relative" style={{ height: `calc(${1 + PINNED} * ${VIEW})` }}>
            {chapters && label && (
                // The boundary with the previous scene, scrolling past with the page.
                <div aria-hidden className="absolute inset-x-0 top-0 z-10 flex -translate-y-1/2 items-center gap-4 px-6 text-muted-foreground">
                    <span className="h-px flex-1 bg-muted-foreground/40" />
                    <span className="whitespace-nowrap text-lg">{label}</span>
                    <span className="h-px flex-1 bg-muted-foreground/40" />
                </div>
            )}
            <div
                className="sticky top-0 flex flex-col px-6"
                // Padding below shifts the content's center up from the middle to the reading line.
                // "safe center": a scene taller than the screen starts at the top instead of being cut off.
                style={{ height: `calc${VIEW}`, paddingBottom: `calc(${1 - 2 * READING_LINE} * ${VIEW})`, justifyContent: 'safe center' }}
            >
                <div ref={contentRef} className="mx-auto w-full max-w-2xl text-center will-change-[opacity]">
                    {label && !chapters && <p className={sceneLabelClass}>{label}</p>}
                    {children}
                </div>
                {hint && <div ref={hintRef} className="absolute inset-x-0 bottom-10 flex justify-center">{hint}</div>}
            </div>
        </section>
    );
}
