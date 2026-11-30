'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { noteHref } from "./links";

// Link to a note. On the page that lists notes it's a native #anchor (fires `hashchange`,
// which opens the target Panel); elsewhere it's a normal client-side link.
export default function NoteLink({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
    const pathname = usePathname();
    const href = noteHref(id);
    const [page] = href.split('#');

    if (pathname !== page) return <Link href={href} className={className}>{children}</Link>;

    return (
        <a
            href={`#${id}`}
            className={className}
            onClick={() => {
                // Same hash again: no hashchange fires, so nudge the Panel ourselves.
                if (window.location.hash === `#${id}`) window.dispatchEvent(new HashChangeEvent('hashchange'));
            }}
        >
            {children}
        </a>
    );
}
