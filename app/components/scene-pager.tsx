'use client';

import { useEffect } from "react";
import { READING_LINE, prefersReducedMotion } from "./scroll-root";

// Turns the page's scroll container (#scroll-root) into a pager over its scenes: one scroll
// action moves exactly one scene, the same way for mouse wheels, trackpads, touch and keys.
//
//  - Scrolling starts moving the page a little right away (a preview of the next scene).
//  - Let go before the threshold and it springs back; pass it (or flick fast on touch) and it
//    glides on to the next scene, resting with the scene's text on the reading line.
//  - Leftover momentum (a spinning wheel, trackpad inertia, a long swipe) never carries past one
//    scene; a new, deliberate gesture is needed for the next.
//  - Anything that scrolls natively (scrollbar, find-in-page, tabbing to a link) settles on the
//    nearest scene afterwards.
// With reduced motion, scenes change instantly and there's no preview.

const COMMIT = 0.12;        // wheel: accumulated scroll (fraction of a screen) that moves a scene
const COMMIT_TOUCH = 0.15;  // touch: drag distance (fraction of a screen) that moves a scene
const FLICK = 0.3;          // touch: release speed (px/ms) that moves a scene regardless of distance
const HELD = 100;           // touch: ms the finger rested before release; then it isn't a flick
const PREVIEW = 0.1;        // wheel: how far the page leans toward the next scene before committing
const TOUCH_FOLLOW = 0.6;   // touch: the page follows the finger at this fraction of its travel
const WHEEL_IDLE = 140;     // ms without wheel input = the gesture has ended
const MOVE_MS = 800;        // scene-to-scene glide
const BACK_MS = 420;        // spring back

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export default function ScenePager({ selector = '[data-scene]' }: { selector?: string }) {
    useEffect(() => {
        const root = document.getElementById('scroll-root');
        if (!root) return;
        const reduced = prefersReducedMotion();

        // Resting scroll positions: the top of the page, each later scene with its center on the
        // reading line, and the very bottom if there's more below the last scene (the footer).
        let stops: number[] = [0];
        const measure = () => {
            const vh = root.clientHeight;
            const max = root.scrollHeight - vh;
            const rootTop = root.getBoundingClientRect().top;
            stops = [...root.querySelectorAll<HTMLElement>(selector)].map((el, i) => {
                if (i === 0) return 0;
                const r = el.getBoundingClientRect();
                return clamp(root.scrollTop + r.top - rootTop + r.height / 2 - READING_LINE * vh, 0, max);
            });
            if (stops.length === 0) stops = [0];
            if (max - stops[stops.length - 1] > 24) stops.push(max);
        };
        const nearest = (y: number) => stops.reduce((best, s, i) => (Math.abs(s - y) < Math.abs(stops[best] - y) ? i : best), 0);

        // --- Animation: we drive scrollTop ourselves. ---
        let lastSet = -1;
        const setScroll = (y: number) => {
            lastSet = Math.round(y);
            root.scrollTop = y;
        };
        let anim: { from: number; to: number; start: number; ms: number; ease: (t: number) => number } | null = null;
        let frame = 0;
        const tick = (now: number) => {
            frame = 0;
            if (!anim) return;
            const t = Math.min(1, (now - anim.start) / anim.ms);
            setScroll(anim.from + (anim.to - anim.from) * anim.ease(t));
            if (t < 1) frame = requestAnimationFrame(tick);
            else anim = null;
        };
        const glide = (to: number, ms: number, ease: (t: number) => number) => {
            if (reduced) {
                anim = null;
                setScroll(to);
                return;
            }
            anim = { from: root.scrollTop, to, start: performance.now(), ms, ease };
            if (!frame) frame = requestAnimationFrame(tick);
        };

        measure();
        let index = nearest(root.scrollTop);
        const goTo = (i: number) => {
            if (i < 0 || i >= stops.length) return springBack();
            index = i;
            glide(stops[index], MOVE_MS, easeInOutCubic);
        };
        const springBack = () => glide(stops[index], BACK_MS, easeOutCubic);

        // --- Wheel (mouse and trackpad). ---
        let acc = 0;            // scroll accumulated in the current gesture
        let locked = false;     // this gesture already moved a scene; ignore its leftover momentum
        let recent: number[] = [];
        let wheelTimer = 0;
        const endWheel = () => {
            locked = false;
            recent = [];
            if (acc !== 0) {
                acc = 0;
                springBack();
            }
        };
        const onWheel = (e: WheelEvent) => {
            if (e.ctrlKey) return; // trackpad pinch-zoom
            e.preventDefault();
            const vh = root.clientHeight;
            const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? vh : 1);
            window.clearTimeout(wheelTimer);
            wheelTimer = window.setTimeout(endWheel, WHEEL_IDLE);

            const size = Math.abs(dy);
            const before = Math.max(0, ...recent);
            recent = [...recent.slice(-3), size];
            if (locked) {
                // Momentum only decays; a fresh push after the glide starts a new gesture.
                if (anim || size < 10 || size <= before * 1.4) return;
                locked = false;
                acc = 0;
            }

            acc += dy;
            if (Math.abs(acc) >= COMMIT * vh) {
                const dir = Math.sign(acc);
                locked = true;
                acc = 0;
                goTo(index + dir);
            } else if (!reduced) {
                // Lean toward where the gesture is heading.
                const lean = Math.sign(acc) * PREVIEW * vh * Math.min(1, Math.abs(acc) / (COMMIT * vh));
                glide(clamp(stops[index] + lean, 0, root.scrollHeight - vh), 160, easeOutCubic);
            }
        };

        // --- Touch. ---
        let touch: { startY: number; lastY: number; lastT: number; v: number; moving: boolean } | null = null;
        const onTouchStart = (e: TouchEvent) => {
            touch = e.touches.length === 1 && !anim
                ? { startY: e.touches[0].clientY, lastY: e.touches[0].clientY, lastT: e.timeStamp, v: 0, moving: false }
                : null;
        };
        const onTouchMove = (e: TouchEvent) => {
            if (!touch || e.touches.length !== 1) return;
            const y = e.touches[0].clientY;
            const dragged = touch.startY - y; // positive: finger moved up, page heads down
            if (!touch.moving && Math.abs(dragged) < 6) return;
            touch.moving = true;
            e.preventDefault();
            const dt = Math.max(1, e.timeStamp - touch.lastT);
            touch.v = 0.7 * ((touch.lastY - y) / dt) + 0.3 * touch.v;
            touch.lastY = y;
            touch.lastT = e.timeStamp;
            if (!reduced) setScroll(clamp(stops[index] + dragged * TOUCH_FOLLOW, 0, root.scrollHeight - root.clientHeight));
        };
        const onTouchEnd = (e: TouchEvent) => {
            if (!touch) return;
            const { startY, lastY, lastT, v, moving } = touch;
            touch = null;
            if (!moving) return; // a tap: leave links alone
            const dragged = startY - lastY;
            const dir = Math.sign(dragged);
            const fast = e.timeStamp - lastT < HELD && Math.abs(v) >= FLICK && Math.sign(v) === dir;
            if (dir !== 0 && (fast || Math.abs(dragged) >= COMMIT_TOUCH * root.clientHeight)) goTo(index + dir);
            else springBack();
        };

        // --- Keyboard. ---
        const onKey = (e: KeyboardEvent) => {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            const el = e.target as HTMLElement | null;
            if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName) || el.closest('[role=menu]'))) return;
            let next: number | null = null;
            if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) next = index + 1;
            else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) next = index - 1;
            else if (e.key === 'Home') next = 0;
            else if (e.key === 'End') next = stops.length - 1;
            if (next === null) return;
            e.preventDefault();
            if (next >= 0 && next < stops.length && next !== index) goTo(next);
        };

        // --- Native scrolling we didn't cause: settle on the nearest scene once it stops. ---
        let nativeTimer = 0;
        const onScroll = () => {
            if (Math.abs(root.scrollTop - lastSet) <= 1) return;
            anim = null;
            window.clearTimeout(nativeTimer);
            nativeTimer = window.setTimeout(() => {
                index = nearest(root.scrollTop);
                glide(stops[index], BACK_MS, easeOutCubic);
            }, 150);
        };

        // Re-measure when the layout changes (fonts, resize) and stay on the current scene.
        const resize = new ResizeObserver(() => {
            measure();
            index = Math.min(index, stops.length - 1);
            if (!anim && !touch && acc === 0) setScroll(stops[index]);
        });
        if (root.firstElementChild) resize.observe(root.firstElementChild);
        resize.observe(root);

        root.addEventListener('wheel', onWheel, { passive: false });
        root.addEventListener('touchstart', onTouchStart, { passive: true });
        root.addEventListener('touchmove', onTouchMove, { passive: false });
        root.addEventListener('touchend', onTouchEnd);
        root.addEventListener('touchcancel', onTouchEnd);
        root.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('keydown', onKey);

        return () => {
            root.removeEventListener('wheel', onWheel);
            root.removeEventListener('touchstart', onTouchStart);
            root.removeEventListener('touchmove', onTouchMove);
            root.removeEventListener('touchend', onTouchEnd);
            root.removeEventListener('touchcancel', onTouchEnd);
            root.removeEventListener('scroll', onScroll);
            window.removeEventListener('keydown', onKey);
            resize.disconnect();
            window.clearTimeout(wheelTimer);
            window.clearTimeout(nativeTimer);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [selector]);

    return null;
}
