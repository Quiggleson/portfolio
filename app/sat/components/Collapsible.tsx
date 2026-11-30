'use client';

import { ReactNode, useId, useState } from "react";

// Drop-in replacement for the parts of `react-collapsible` the 3SAT tool used
// (that package is unmaintained and doesn't support React 19).
// `open` sets the initial state and re-syncs when it changes, like the original.

interface CollapsibleProps {
    trigger: ReactNode;
    triggerWhenOpen?: ReactNode;
    open?: boolean;
    /** Expand/collapse animation length in ms. */
    transitionTime?: number;
    children?: ReactNode;
}

export default function Collapsible({ trigger, triggerWhenOpen, open: openProp = false, transitionTime = 400, children }: CollapsibleProps) {
    const [open, setOpen] = useState(openProp);
    const [prevOpenProp, setPrevOpenProp] = useState(openProp);
    const contentId = useId();

    // Re-sync when the parent changes `open` (React's "adjust state during render" pattern).
    if (openProp !== prevOpenProp) {
        setPrevOpenProp(openProp);
        setOpen(openProp);
    }

    return (
        <div className="Collapsible">
            <span
                role="button"
                tabIndex={0}
                aria-expanded={open}
                aria-controls={contentId}
                className="Collapsible__trigger cursor-pointer select-none"
                onClick={() => setOpen(!open)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setOpen(!open);
                    }
                }}
            >
                {open && triggerWhenOpen !== undefined ? triggerWhenOpen : trigger}
            </span>
            <div
                id={contentId}
                className={`grid transition-[grid-template-rows] ease-in-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                style={{ transitionDuration: `${transitionTime}ms` }}
            >
                <div className="overflow-hidden">{children}</div>
            </div>
        </div>
    );
}
