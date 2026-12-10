'use client';

import { useEffect, useRef } from "react";
import { readScenePosition, scrollToScene, subscribeScroll } from "./scroll-root";

// A small button pinned to the bottom of the home page that glides to the next scene, so moving
// on doesn't depend on scrolling just the right amount (fiddly on phones). On the first scene it
// reads "scroll" with a gentle bounce, as the page's opening cue; after that it's a quiet chevron.
// It disappears on the last scene.

export default function NextSceneButton() {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const wordRef = useRef<HTMLSpanElement>(null);
    const chevronRef = useRef<SVGSVGElement>(null);
    const nextRef = useRef(1);

    useEffect(() => {
        return subscribeScroll(() => {
            const button = buttonRef.current;
            if (!button) return;
            const scenes = document.querySelectorAll<HTMLElement>('#scroll-root [data-scene]');
            const position = readScenePosition();
            const next = Math.floor(position + 0.05) + 1;
            const show = next < scenes.length;
            const atStart = position < 0.3;
            nextRef.current = next;

            button.style.opacity = show ? '' : '0';
            button.style.pointerEvents = show ? '' : 'none';
            button.tabIndex = show ? 0 : -1;
            button.setAttribute('aria-hidden', show ? 'false' : 'true');
            button.setAttribute('aria-label', show ? `Next: ${scenes[next].dataset.sceneLabel ?? 'next section'}` : 'Next section');
            if (wordRef.current) wordRef.current.style.opacity = atStart ? '1' : '0';
            chevronRef.current?.classList.toggle('animate-bounce', atStart);
        });
    }, []);

    return (
        <button
            ref={buttonRef}
            type="button"
            onClick={() => scrollToScene(nextRef.current)}
            className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1 rounded p-2 text-muted-foreground transition-[opacity,color] duration-300 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <span ref={wordRef} className="text-sm transition-opacity duration-300">scroll</span>
            <svg
                ref={chevronRef}
                aria-hidden
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-bounce motion-reduce:animate-none"
            >
                <path d="m6 9 6 6 6-6" />
            </svg>
        </button>
    );
}
