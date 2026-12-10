'use client';

import { useEffect, useRef } from "react";
import { prefersReducedMotion, readScenePosition, scrollToScene, subscribeScroll } from "./scroll-root";

// The home page's backdrop: a fixed layer that never scrolls. Content (Scenes) comes and goes
// in front of it while it changes slowly with the scroll:
//  - soft grey shapes drift, so each part of the page is lit a little differently;
//  - a faint graph climbs upward, inspired by the old Flash game Axon. It climbs one level per
//    scene: the edge grows as you scroll from one scene toward the next, and lands on the next node
//    as that scene reaches the reading line, marked by a ring that expands and fades. Every node
//    reached keeps a ring, so the graph doubles as a record of how far you've read.
//    Each scene's node is also a link: clicking it scrolls to that scene, whenever it's on screen.
// It only animates while scrolling (and briefly after a landing); colors come from the theme's
// stage tokens.

const BLOBS = [
    { x: 14, y: 20, size: 75, dx: 16, dy: -28, alpha: 0.9 },
    { x: 82, y: 28, size: 85, dx: -20, dy: 22, alpha: 0.7 },
    { x: 38, y: 88, size: 95, dx: 12, dy: -42, alpha: 0.8 },
    { x: 92, y: 92, size: 60, dx: -28, dy: -18, alpha: 0.55 },
];

const LEVELS = 48;      // graph levels generated
const MAX_WIDTH = 960;  // the graph stays in a centered column on wide screens

interface Level { nodes: { x: number; dy: number }[]; pick: number }

function mulberry32(seed: number) {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function buildGraph(): Level[] {
    const rand = mulberry32(0xa50e);
    const levels: Level[] = [{ nodes: [{ x: 0.5, dy: 0 }], pick: 0 }];
    for (let i = 1; i < LEVELS; i++) {
        const prev = levels[i - 1];
        const from = prev.nodes[prev.pick].x;
        const count = 2 + Math.floor(rand() * 2);
        const gap = 0.16 + rand() * 0.08;
        const start = clamp(from - (gap * (count - 1)) / 2 + (rand() - 0.5) * 0.2, 0.06, 0.94 - gap * (count - 1));
        const nodes = Array.from({ length: count }, (_, j) => ({
            x: clamp(start + j * gap + (rand() - 0.5) * 0.04, 0.04, 0.96),
            dy: (rand() - 0.5) * 0.4,
        }));
        levels.push({ nodes, pick: Math.floor(rand() * count) });
    }
    return levels;
}

function readInk(): string {
    return getComputedStyle(document.documentElement).getPropertyValue('--stage-ink').trim().split(/\s+/).join(',') || '128,128,128';
}

interface Pulse { level: number; start: number }
const PULSE_MS = 1100;

/** Where a scene's node (the picked node of each level) was drawn. */
interface NodeSpot { level: number; x: number; y: number }

function draw(
    ctx: CanvasRenderingContext2D, w: number, h: number, climb: number, levels: Level[], ink: string, pulses: Pulse[], now: number,
): NodeSpot[] {
    const spots: NodeSpot[] = [];
    ctx.clearRect(0, 0, w, h);
    const rgba = (a: number) => `rgba(${ink},${a.toFixed(3)})`;

    const spacing = Math.max(64, h * 0.2);
    const columnW = Math.min(w, MAX_WIDTH);
    const left = (w - columnW) / 2;
    climb = clamp(climb, 0, LEVELS - 1);
    const head = Math.floor(climb);
    const frac = ease(climb - head);

    // Level 0 sits near the bottom; once the head reaches the middle, the world scrolls instead.
    const base = h * 0.8;
    const anchor = h * 0.48;
    const camera = Math.max(0, (head + frac) * spacing - (base - anchor));
    const at = (level: number, n: { x: number; dy: number }) => ({
        x: left + n.x * columnW,
        y: base - (level + n.dy) * spacing + camera,
    });
    const chosen = (level: number) => at(level, levels[level].nodes[levels[level].pick]);

    // The path climbed so far, plus the edge currently growing.
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = rgba(0.3);
    ctx.beginPath();
    const first = chosen(0);
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i <= Math.min(head, LEVELS - 1); i++) {
        const p = chosen(i);
        ctx.lineTo(p.x, p.y);
    }
    if (head + 1 < LEVELS && frac > 0) {
        const a = chosen(head);
        const b = chosen(head + 1);
        ctx.lineTo(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac);
    }
    ctx.stroke();

    // Nodes: candidates fade in as they come down toward the head; ones not picked fade away.
    // Every node reached is drawn larger, with a ring around it.
    for (let level = 0; level < LEVELS; level++) {
        const rel = level - (head + frac); // levels above the head (negative: already passed)
        if (rel > 5) break;
        levels[level].nodes.forEach((n, j) => {
            const p = at(level, n);
            if (p.y < -20 || p.y > h + 20) return;
            const picked = j === levels[level].pick;
            const reached = picked && rel <= 0;
            let alpha: number;
            if (reached) alpha = 0.7;
            else if (rel <= 0) alpha = 0.22 * clamp(1 + rel / 1.5, 0, 1);
            else alpha = (picked && rel < 1 ? 0.22 + 0.28 * (1 - rel) : 0.22) * clamp(1 - (rel - 1) / 4, 0, 1);
            if (alpha <= 0.005) return;
            if (picked) spots.push({ level, x: p.x, y: p.y });
            ctx.fillStyle = rgba(alpha);
            ctx.beginPath();
            ctx.arc(p.x, p.y, reached ? 4.5 : 2.6, 0, Math.PI * 2);
            ctx.fill();
            if (reached) {
                ctx.strokeStyle = rgba(0.22);
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
    }

    // Landing: a ring that expands and fades from the node just reached.
    for (const pulse of pulses) {
        const t = (now - pulse.start) / PULSE_MS;
        if (t < 0 || t >= 1) continue;
        const p = chosen(Math.min(pulse.level, LEVELS - 1));
        const e = 1 - (1 - t) ** 3;
        ctx.strokeStyle = rgba(0.45 * (1 - t));
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10 + e * Math.min(w, h) * 0.35, 0, Math.PI * 2);
        ctx.stroke();
    }
    return spots;
}

/** Most scene nodes on screen at once; each gets one of these clickable spots. */
const NODE_BUTTONS = 8;

export default function Stage() {
    const rootRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);

    useEffect(() => {
        const root = rootRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!root || !canvas || !ctx) return;

        const levels = buildGraph();
        const reduced = prefersReducedMotion();
        let ink = readInk();
        let w = 0;
        let h = 0;
        let frame = 0;
        // Eased values (current) chase where the scroll says they should be (target).
        const target = { progress: 0, climb: 0 };
        const current = { progress: 0, climb: 0 };
        let pulses: Pulse[] = [];

        // Clickable spots follow every scene node on screen, however faded. The one exception: a node
        // sitting right under a visible link, where the click goes to the link instead.
        const placeButtons = (spots: NodeSpot[]) => {
            const scenes = document.querySelectorAll<HTMLElement>('#scroll-root [data-scene]');
            const box = root.getBoundingClientRect();
            const links = [...document.querySelectorAll<HTMLElement>('#scroll-root [data-scene] a, #scroll-root [data-scene] button, #scroll-root footer a')]
                .filter((el) => getComputedStyle(el).pointerEvents !== 'none')
                .map((el) => el.getBoundingClientRect())
                .filter((r) => r.bottom > box.top && r.top < box.bottom);
            const overLink = (s: NodeSpot) => links.some((r) =>
                s.x + 16 > r.left - box.left && s.x - 16 < r.right - box.left && s.y + 16 > r.top - box.top && s.y - 16 < r.bottom - box.top);
            const onScreen = (s: NodeSpot) => s.x >= 0 && s.x <= w && s.y >= 0 && s.y <= h;
            const targets = spots.filter((s) => s.level < scenes.length && onScreen(s) && !overLink(s));
            buttonsRef.current.forEach((button, i) => {
                if (!button) return;
                const spot = targets[i];
                button.hidden = !spot;
                if (!spot) return;
                button.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px)`;
                button.dataset.level = String(spot.level);
                button.setAttribute('aria-label', `Go to ${scenes[spot.level].dataset.sceneLabel ?? 'the top'}`);
            });
        };

        const render = (now = performance.now()) => {
            root.style.setProperty('--p', current.progress.toFixed(4));
            pulses = pulses.filter((p) => now - p.start < PULSE_MS);
            placeButtons(draw(ctx, w, h, current.climb, levels, ink, reduced ? [] : pulses, now));
        };

        // Ease toward the scroll position so wheel steps glide instead of jumping.
        const tick = (now: number) => {
            frame = 0;
            const before = current.climb;
            let moving = false;
            for (const key of ['progress', 'climb'] as const) {
                current[key] += (target[key] - current[key]) * 0.14;
                if (Math.abs(target[key] - current[key]) < 0.0004) current[key] = target[key];
                else moving = true;
            }
            // Reached the next scene going forward: that node lands.
            if (Math.floor(current.climb + 1e-6) > Math.floor(before + 1e-6)) {
                pulses.push({ level: Math.floor(current.climb + 1e-6), start: now });
            }
            render(now);
            if (moving || pulses.length) frame = requestAnimationFrame(tick);
        };

        const resize = () => {
            const dpr = window.devicePixelRatio || 1;
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            render();
        };

        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);

        // Re-read colors when the theme changes.
        const themeObserver = new MutationObserver(() => {
            ink = readInk();
            render();
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        const unsubscribe = subscribeScroll(({ progress }) => {
            target.progress = progress;
            target.climb = readScenePosition();
            if (reduced) {
                Object.assign(current, target);
                render();
            } else if (!frame) {
                frame = requestAnimationFrame(tick);
            }
        });
        Object.assign(current, target);
        resize();

        return () => {
            unsubscribe();
            resizeObserver.disconnect();
            themeObserver.disconnect();
            if (frame) cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <>
        <div ref={rootRef} aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 top-14 z-0 overflow-hidden bg-gradient-to-b from-stage to-stage-2">
            {BLOBS.map((b, i) => (
                <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                        left: `${b.x}%`,
                        top: `${b.y}%`,
                        width: `${b.size}vmax`,
                        height: `${b.size}vmax`,
                        background: `radial-gradient(closest-side, rgb(var(--stage-blob) / ${b.alpha}), rgb(var(--stage-blob) / 0))`,
                        transform: `translate(-50%, -50%) translate3d(calc(var(--p, 0) * ${b.dx}vw), calc(var(--p, 0) * ${b.dy}vh), 0)`,
                    }}
                />
            ))}
            {/* Faded around the reading line, where the scenes' text sits, so the graph never competes with it. */}
            <canvas
                ref={canvasRef}
                className="absolute inset-0 size-full"
                style={{
                    maskImage: 'radial-gradient(ellipse 46% 36% at 50% 40%, rgb(0 0 0 / 0.12) 35%, #000 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 46% 36% at 50% 40%, rgb(0 0 0 / 0.12) 35%, #000 100%)',
                }}
            />
        </div>
        {/* Clickable scene nodes, above the scenes so they can be clicked; positioned by placeButtons. */}
        <nav aria-label="Sections" className="pointer-events-none fixed inset-x-0 bottom-0 top-14 z-20 overflow-hidden">
            {Array.from({ length: NODE_BUTTONS }, (_, i) => (
                <button
                    key={i}
                    ref={(el) => { buttonsRef.current[i] = el; }}
                    type="button"
                    hidden
                    onClick={(e) => scrollToScene(Number(e.currentTarget.dataset.level))}
                    className="pointer-events-auto absolute left-0 top-0 -ml-4 -mt-4 size-8 rounded-full border border-transparent transition-colors hover:border-stage-ink/50 focus-visible:border-stage-ink/80 focus-visible:outline-none"
                />
            ))}
        </nav>
        </>
    );
}
