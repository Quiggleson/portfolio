'use client';

import { useEffect, useRef } from "react";
import { prefersReducedMotion, readStory, subscribeScroll } from "./scroll-root";
import { ScrollVariant, useScrollVariant } from "./scroll-variant";

// The home page's backdrop: a fixed layer that never scrolls. Content (Scenes) comes and goes
// in front of it while it changes slowly with scroll progress:
//  - soft grey shapes drift, so each part of the page is lit a little differently;
//  - a faint graph climbs upward, inspired by the old Flash game Axon: it starts as one node at the
//    bottom, new candidate nodes appear above, and an edge grows to one of them as you scroll.
// It only animates while scrolling; colors come from the theme's stage tokens.
//
// Two of the scroll experiments (scroll-variant.tsx) use the stage to mark section boundaries:
//  - "light": each scene has its own lighting; it shifts while you cross into the next scene.
//  - "milestones": the graph climbs one level per scene, growing while you read and landing on the
//    next node, with a soft pulse, when you reach the end of the scene.

// Lighting per scene for the "light" experiment, cycled if there are more scenes:
// where the light sits (% of the screen), how bright it is, and how much the backdrop dims.
const LIGHTS = [
    { x: 50, y: 12, k: 0.9, dim: 0 },
    { x: 12, y: 45, k: 0.75, dim: 0.25 },
    { x: 88, y: 30, k: 0.85, dim: 0.1 },
    { x: 50, y: 95, k: 0.8, dim: 0.3 },
    { x: 18, y: 10, k: 0.95, dim: 0.05 },
    { x: 85, y: 85, k: 0.75, dim: 0.2 },
    { x: 50, y: 50, k: 0.6, dim: 0.35 },
];

const BLOBS = [
    { x: 14, y: 20, size: 75, dx: 16, dy: -28, alpha: 0.9 },
    { x: 82, y: 28, size: 85, dx: -20, dy: 22, alpha: 0.7 },
    { x: 38, y: 88, size: 95, dx: 12, dy: -42, alpha: 0.8 },
    { x: 92, y: 92, size: 60, dx: -28, dy: -18, alpha: 0.55 },
];

const LEVELS = 48;      // graph levels generated
const CLIMB = 16;       // levels climbed between the top and the bottom of the page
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

function draw(
    ctx: CanvasRenderingContext2D, w: number, h: number, climb: number, levels: Level[], ink: string,
    milestones: boolean, pulses: Pulse[], now: number,
) {
    ctx.clearRect(0, 0, w, h);
    const rgba = (a: number) => `rgba(${ink},${a.toFixed(3)})`;

    const spacing = Math.max(64, h * (milestones ? 0.2 : 0.15));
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
    ctx.lineWidth = milestones ? 1.5 : 1.25;
    ctx.strokeStyle = rgba(milestones ? 0.3 : 0.22);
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
    for (let level = 0; level < LEVELS; level++) {
        const rel = level - (head + frac); // levels above the head (negative: already passed)
        if (rel > 5) break;
        levels[level].nodes.forEach((n, j) => {
            const p = at(level, n);
            if (p.y < -20 || p.y > h + 20) return;
            const picked = j === levels[level].pick;
            let alpha: number;
            if (rel <= 0) alpha = picked ? 0.5 : 0.22 * clamp(1 + rel / 1.5, 0, 1);
            else alpha = (picked && rel < 1 ? 0.22 + 0.28 * (1 - rel) : 0.22) * clamp(1 - (rel - 1) / 4, 0, 1);
            if (alpha <= 0.005) return;
            ctx.fillStyle = rgba(milestones && picked && rel <= 0 ? 0.7 : alpha);
            ctx.beginPath();
            ctx.arc(p.x, p.y, picked && rel <= 0 ? (milestones ? 4.5 : 3.2) : 2.6, 0, Math.PI * 2);
            ctx.fill();
            // Milestones: every reached scene node keeps a ring.
            if (milestones && picked && rel <= 0) {
                ctx.strokeStyle = rgba(0.22);
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
    }

    // A soft ring marks the head of the climb.
    const tip = chosen(Math.min(head, LEVELS - 1));
    ctx.strokeStyle = rgba(0.16);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 8, 0, Math.PI * 2);
    ctx.stroke();

    // Landing pulses: a ring that expands and fades from a node that was just reached.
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
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export default function Stage() {
    const variant = useScrollVariant();
    const rootRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const variantRef = useRef<ScrollVariant>(variant);
    const refreshRef = useRef<() => void>(() => {});

    useEffect(() => {
        variantRef.current = variant;
        refreshRef.current();
    }, [variant]);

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
        let progress = 0;
        // Eased values (current) chase where the scroll says they should be (target).
        const target = { progress: 0, climb: 0, story: 0 };
        const current = { progress: 0, climb: 0, story: 0 };
        let pulses: Pulse[] = [];

        const render = (now = performance.now()) => {
            const milestones = variantRef.current === 'milestones';
            root.style.setProperty('--p', current.progress.toFixed(4));

            // Light: blend this scene's lighting into the next one's during the hand-off.
            const i = Math.floor(current.story);
            const f = smooth(current.story - i);
            const a = LIGHTS[((i % LIGHTS.length) + LIGHTS.length) % LIGHTS.length];
            const b = LIGHTS[(i + 1) % LIGHTS.length];
            root.style.setProperty('--lx', `${a.x + (b.x - a.x) * f}%`);
            root.style.setProperty('--ly', `${a.y + (b.y - a.y) * f}%`);
            root.style.setProperty('--lk', (a.k + (b.k - a.k) * f).toFixed(3));
            root.style.setProperty('--ldim', (a.dim + (b.dim - a.dim) * f).toFixed(3));

            // Milestones: a brief brightening of the whole stage when a scene is completed.
            pulses = pulses.filter((pl) => now - pl.start < PULSE_MS);
            const flash = pulses.reduce((m, pl) => Math.max(m, 1 - (now - pl.start) / 500), 0);
            root.style.setProperty('--flash', (milestones ? 0.07 * Math.max(0, flash) : 0).toFixed(3));

            draw(ctx, w, h, current.climb, levels, ink, milestones, reduced ? [] : pulses, now);
        };

        // Ease toward the scroll position so wheel steps glide instead of jumping.
        const tick = (now: number) => {
            frame = 0;
            const before = current.climb;
            let moving = false;
            for (const key of ['progress', 'climb', 'story'] as const) {
                current[key] += (target[key] - current[key]) * 0.14;
                if (Math.abs(target[key] - current[key]) < 0.0004) current[key] = target[key];
                else moving = true;
            }
            // A scene was completed (the climb reached the next whole level, going forward).
            if (variantRef.current === 'milestones' && Math.floor(current.climb + 1e-6) > Math.floor(before + 1e-6)) {
                pulses.push({ level: Math.floor(current.climb + 1e-6), start: now });
            }
            render(now);
            if (moving || pulses.length) frame = requestAnimationFrame(tick);
        };
        const kick = () => {
            if (reduced) {
                Object.assign(current, target);
                render();
            } else if (!frame) {
                frame = requestAnimationFrame(tick);
            }
        };

        const update = () => {
            const story = readStory();
            target.progress = progress;
            target.climb = variantRef.current === 'milestones' ? story.index + story.hold : progress * CLIMB;
            target.story = story.index + story.transition;
            kick();
        };
        refreshRef.current = update;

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

        const unsubscribe = subscribeScroll((state) => {
            progress = state.progress;
            update();
        });
        Object.assign(current, target);
        resize();

        return () => {
            unsubscribe();
            refreshRef.current = () => {};
            resizeObserver.disconnect();
            themeObserver.disconnect();
            if (frame) cancelAnimationFrame(frame);
        };
    }, []);

    return (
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
            {/* "light" experiment: the scene's own lighting, plus how much the backdrop dims. */}
            <div
                className={`absolute inset-0 transition-opacity duration-700 ${variant === 'light' ? 'opacity-100' : 'opacity-0'}`}
                style={{
                    background: 'radial-gradient(70% 60% at var(--lx, 50%) var(--ly, 20%), rgb(var(--stage-light) / var(--lk, 0.8)), rgb(var(--stage-light) / 0) 100%)',
                }}
            >
                <div className="absolute inset-0 bg-stage-2" style={{ opacity: 'var(--ldim, 0)' }} />
            </div>
            {/* "milestones" experiment: the stage brightens for a moment when a scene is completed. */}
            <div className="absolute inset-0 bg-stage-ink" style={{ opacity: 'var(--flash, 0)' }} />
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
    );
}
