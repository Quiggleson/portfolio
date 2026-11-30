'use client';

import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

// The one shape the whole site is built from: an optional parallax "window" (an image that
// stays put while the page scrolls past it) above a flat caption bar that expands into details.
// Restyle this file and every section and project updates with it.

export interface PanelProps {
    /** Anchor id. Visiting #id opens and scrolls to the panel. */
    id?: string;
    /** Image URL for the parallax window. */
    image?: string;
    /** Size of the parallax window. 'none' renders just the caption bar. */
    window?: 'lg' | 'md' | 'none';
    /** Small line above the title, e.g. dates. */
    eyebrow?: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    /** Expandable details. Without children the panel isn't expandable. */
    children?: ReactNode;
    defaultOpen?: boolean;
    className?: string;
}

const windowHeight = {
    lg: 'h-[40vh]',
    md: 'h-[30vh]',
};

export default function Panel({
    id, image, window: windowSize = 'none', eyebrow, title, subtitle, children, defaultOpen = false, className = '',
}: PanelProps) {
    const [open, setOpen] = useState(defaultOpen);
    const detailsId = useId();
    const rootRef = useRef<HTMLElement>(null);
    const detailsRef = useRef<HTMLDivElement>(null);
    const { ref: windowRef, inView } = useInView();

    // Collapsed details stay in the DOM (for search engines) but out of tab order.
    useEffect(() => {
        if (detailsRef.current) detailsRef.current.inert = !open;
    }, [open]);

    // Deep links: /projects#scribe opens and scrolls to that panel.
    useEffect(() => {
        if (!id) return;
        const check = () => {
            if (decodeURIComponent(window.location.hash.slice(1)) !== id) return;
            setOpen(true);
            requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        };
        check();
        window.addEventListener('hashchange', check);
        return () => window.removeEventListener('hashchange', check);
    }, [id]);

    const expandable = children !== undefined && children !== null && children !== false;

    const bar = (
        <div className="w-full px-3 py-2 text-left">
            {eyebrow && <div className="italic text-muted-foreground">{eyebrow}</div>}
            <div className="flex items-baseline gap-2 text-xl">
                <span>{title}</span>
                {expandable && <span aria-hidden className="text-muted-foreground">{open ? '−' : '+'}</span>}
            </div>
            {subtitle && <div className="text-muted-foreground">{subtitle}</div>}
        </div>
    );

    return (
        <article ref={rootRef} id={id} className={`relative scroll-mt-4 bg-surface text-surface-foreground ${className}`}>
            {windowSize !== 'none' && image && (
                <div ref={windowRef} className={`relative overflow-hidden ${windowHeight[windowSize]}`}>
                    <div
                        aria-hidden
                        className={`absolute inset-0 bg-cover bg-center transition-[filter] duration-500 ease-in-out md:bg-fixed ${inView ? 'blur-0' : 'blur-sm'}`}
                        style={{ backgroundImage: `url("${image}")` }}
                    />
                </div>
            )}
            {expandable ? (
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={detailsId}
                    onClick={() => setOpen(!open)}
                    className="block w-full hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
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
                        <div className="px-3 pb-3 pl-6">{children}</div>
                    </div>
                </div>
            )}
        </article>
    );
}
