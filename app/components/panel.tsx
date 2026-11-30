'use client';

import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

// The one shape the whole site is built from: an optional parallax "window" (an image that
// stays put while the page scrolls past it) above a caption bar that expands into details.
// Restyle this file and every section, project, and achievement updates with it.

export interface PanelProps {
    /** Anchor id. Visiting #id opens and scrolls to the panel. */
    id?: string;
    /** Image URL for the parallax window. */
    image?: string;
    /** Size of the parallax window. 'none' renders just the caption bar. */
    window?: 'lg' | 'md' | 'none';
    /** Leading visual in the caption bar (badge, icon). */
    icon?: ReactNode;
    /** Small line above the title (dates, labels, tags). */
    eyebrow?: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    /** Trailing content in the caption bar (points, status). */
    aside?: ReactNode;
    /** Expandable details. Without children the panel isn't expandable. */
    children?: ReactNode;
    defaultOpen?: boolean;
    /** Controlled open state (optional). */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Quieter styling, e.g. for locked achievements. */
    muted?: boolean;
    className?: string;
}

const windowHeight = {
    lg: 'h-[40vh] min-h-56',
    md: 'h-40 sm:h-56',
};

export default function Panel({
    id, image, window: windowSize = 'none', icon, eyebrow, title, subtitle, aside, children,
    defaultOpen = false, open: openProp, onOpenChange, muted = false, className = '',
}: PanelProps) {
    const [openState, setOpenState] = useState(defaultOpen);
    const open = openProp ?? openState;
    const setOpen = (next: boolean) => {
        setOpenState(next);
        onOpenChange?.(next);
    };

    const detailsId = useId();
    const rootRef = useRef<HTMLElement>(null);
    const detailsRef = useRef<HTMLDivElement>(null);
    const { ref: windowRef, inView } = useInView({ threshold: 0.35 });

    // Collapsed details stay in the DOM (for search engines) but out of tab order.
    useEffect(() => {
        if (detailsRef.current) detailsRef.current.inert = !open;
    }, [open]);

    // Deep links: /projects#scribe opens and scrolls to that panel.
    useEffect(() => {
        if (!id) return;
        const check = () => {
            if (decodeURIComponent(window.location.hash.slice(1)) !== id) return;
            setOpenState(true);
            onOpenChange?.(true);
            requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        };
        check();
        window.addEventListener('hashchange', check);
        return () => window.removeEventListener('hashchange', check);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const expandable = children !== undefined && children !== null && children !== false;

    const bar = (
        <div className="flex w-full items-center gap-4 px-4 py-3 text-left sm:px-5 sm:py-4">
            {icon && <div className="shrink-0">{icon}</div>}
            <div className="min-w-0 flex-1">
                {eyebrow && <div className="mb-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{eyebrow}</div>}
                <div className="text-lg font-bold leading-tight sm:text-xl">{title}</div>
                {subtitle && <div className="mt-0.5 text-sm text-muted-foreground sm:text-base">{subtitle}</div>}
            </div>
            {aside && <div className="shrink-0">{aside}</div>}
            {expandable && (
                <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    className={`shrink-0 text-muted-foreground transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>
                    <path d="m6 9 6 6 6-6" />
                </svg>
            )}
        </div>
    );

    return (
        <article
            ref={rootRef}
            id={id}
            className={`scroll-mt-6 overflow-hidden rounded-2xl border border-border bg-surface text-surface-foreground shadow-sm transition-shadow hover:shadow-md ${muted ? 'opacity-70' : ''} ${className}`}
        >
            {windowSize !== 'none' && (
                <div ref={windowRef} className={`relative overflow-hidden ${windowHeight[windowSize]}`}>
                    {image ? (
                        <div
                            aria-hidden
                            className={`absolute inset-0 bg-cover bg-center transition-[filter,transform] duration-700 ease-out md:bg-fixed ${inView ? 'blur-0' : 'scale-105 blur-sm'} ${muted ? 'grayscale' : ''}`}
                            style={{ backgroundImage: `url("${image}")` }}
                        />
                    ) : (
                        <NetworkPattern seed={id ?? 'panel'} />
                    )}
                </div>
            )}
            {expandable ? (
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={detailsId}
                    onClick={() => setOpen(!open)}
                    className="block w-full transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                    {bar}
                </button>
            ) : bar}
            {expandable && (
                <div
                    id={detailsId}
                    ref={detailsRef}
                    className={`grid transition-[grid-template-rows] duration-500 ease-in-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                >
                    <div className="overflow-hidden">
                        <div className="border-t border-border px-4 py-4 sm:px-5">{children}</div>
                    </div>
                </div>
            )}
        </article>
    );
}

// Decorative stand-in for a missing image: a little node graph in theme colors.
function NetworkPattern({ seed }: { seed: string }) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const rand = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;

    const nodes = Array.from({ length: 14 }, (_, i) => ({ x: (i / 13) * 100, y: 15 + rand() * 70 }));
    return (
        <svg aria-hidden className="absolute inset-0 size-full bg-muted" preserveAspectRatio="none" viewBox="0 0 100 100">
            {nodes.slice(1).map((n, i) => (
                <line key={i} x1={nodes[i].x} y1={nodes[i].y} x2={n.x} y2={n.y} className="stroke-muted-foreground/30" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
            ))}
            {nodes.map((n, i) => (
                <circle key={i} cx={n.x} cy={n.y} r="1.2" className="fill-muted-foreground/40" />
            ))}
        </svg>
    );
}
