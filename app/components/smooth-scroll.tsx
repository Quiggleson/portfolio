'use client';

import Lenis from "lenis";
import { useEffect } from "react";
import { prefersReducedMotion } from "./scroll-root";

// Softens wheel scrolling in the page's scroll container (#scroll-root): each mouse-wheel notch
// glides instead of jumping 100px. Touch, keyboard and scrollbar dragging stay native.
// Uses Lenis (darkroomengineering/lenis) for the glide.
//
// Optionally settles snap targets (scenes) in the middle of the screen when scrolling stops:
//  - heading toward a target and within 40% of a screen of it: glide onto it;
//  - overshot a target in a long, fast scroll: glide back onto it;
//  - otherwise (including slowly leaving the target you started on) stay put, so slow notch-by-notch
//    scrolling never gets dragged back and stopping between scenes leaves you on the stage.
// This is our own code rather than lenis/snap, which measures against the window and lands ~30px
// off in a scroll container below the nav, and can't tell leaving a scene from overshooting one.
//
// With reduced motion this does nothing: scrolling stays native and the CSS scroll-snap rule in
// globals.css provides the snapping instead.

interface SmoothScrollProps {
    /** Elements to settle in the middle of the screen, e.g. "[data-scene]". */
    snapSelector?: string;
}

const RANGE = 0.4;        // snap toward a target within 40% of a screen
const OVERSHOOT = 0.3;    // only snap back after a scroll at least 30% of a screen long
const SAME_SPOT = 0.1;    // a target within 10% of where scrolling began is the one being left
const NUDGE = 0.04;       // tiny misalignments (under 4%) are always corrected
const DELAY = 160;        // ms without wheel input before deciding
const DURATION = 0.9;     // s

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

export default function SmoothScroll({ snapSelector }: SmoothScrollProps) {
    useEffect(() => {
        if (prefersReducedMotion()) return;
        const wrapper = document.getElementById('scroll-root');
        const content = wrapper?.firstElementChild;
        if (!wrapper || !(content instanceof HTMLElement)) return;

        const lenis = new Lenis({
            wrapper,
            content,
            autoRaf: true,
            smoothWheel: true,
            syncTouch: false,
            lerp: 0.085, // lower is softer; Lenis' default is 0.1
        });

        if (!snapSelector) return () => lenis.destroy();

        // Scroll positions at which each target sits exactly in the middle of the screen.
        const centeredPositions = () => {
            const view = wrapper.getBoundingClientRect();
            const middle = view.top + wrapper.clientHeight / 2;
            return [...wrapper.querySelectorAll<HTMLElement>(snapSelector)].map((el) => {
                const r = el.getBoundingClientRect();
                return wrapper.scrollTop + r.top + r.height / 2 - middle;
            });
        };

        let anchor = wrapper.scrollTop; // where scrolling last came to rest

        const settle = () => {
            const rest = lenis.isScrolling === 'smooth' ? lenis.targetScroll : wrapper.scrollTop;
            const moved = rest - anchor;
            const vh = wrapper.clientHeight;
            const positions = centeredPositions();
            const nearest = (ok: (p: number) => boolean) => positions
                .filter(ok)
                .sort((a, b) => Math.abs(a - rest) - Math.abs(b - rest))[0];

            const dir = Math.sign(moved);
            const target =
                nearest((p) => Math.abs(p - rest) <= NUDGE * vh) ??
                (dir === 0 ? undefined :
                    nearest((p) => (p - rest) * dir > 0 && Math.abs(p - rest) <= RANGE * vh) ??
                    (Math.abs(moved) >= OVERSHOOT * vh
                        ? nearest((p) => Math.abs(p - rest) <= RANGE * vh && Math.abs(p - anchor) > SAME_SPOT * vh)
                        : undefined));

            if (target !== undefined && Math.abs(target - rest) >= 1) {
                anchor = target;
                lenis.scrollTo(target, { duration: DURATION, easing: easeOutCubic });
            } else {
                anchor = rest;
            }
        };

        // Wheel/trackpad: decide once input pauses, aiming at where the glide will end.
        let timer = 0;
        const onWheel = () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(settle, DELAY);
        };
        // Touch, keyboard, scrollbar: native scrolling reports when it ends. (Skip the ends of
        // Lenis' own glides; the wheel path above handles those.)
        const onScrollEnd = () => {
            if (lenis.isScrolling !== 'smooth') settle();
        };
        wrapper.addEventListener('wheel', onWheel, { passive: true });
        wrapper.addEventListener('scrollend', onScrollEnd);

        return () => {
            window.clearTimeout(timer);
            wrapper.removeEventListener('wheel', onWheel);
            wrapper.removeEventListener('scrollend', onScrollEnd);
            lenis.destroy();
        };
    }, [snapSelector]);

    return null;
}
