import Link from "next/link";
import { Fragment, ReactNode } from "react";
import { slugify } from "../lib/content/parse";

// A deliberately small markdown subset for note bodies:
// paragraphs (blank line), [[wikilinks]], [[id|label]], [label](url), **bold**, *italic*.

const INLINE = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;

export const linkClass = "font-semibold text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary";

/** Where a note lives on the site. Every note is on /projects for now. */
export function noteHref(id: string) {
    return `/projects#${id}`;
}

function inline(text: string, knownIds: Set<string>): ReactNode[] {
    const out: ReactNode[] = [];
    let last = 0;
    for (const m of text.matchAll(INLINE)) {
        if (m.index! > last) out.push(text.slice(last, m.index));
        const key = m.index;
        if (m[1] !== undefined) {
            const id = slugify(m[1]);
            const label = m[2] ?? m[1];
            out.push(knownIds.has(id)
                ? <Link key={key} href={noteHref(id)} className={linkClass}>{label}</Link>
                // Unresolved link, like Obsidian: a note that doesn't exist yet.
                : <span key={key} className="text-muted-foreground" title="No note yet">{label}</span>);
        } else if (m[3] !== undefined) {
            const url = m[4];
            if (!/^(\/|https?:|mailto:)/.test(url)) {
                out.push(m[3]); // Unsupported scheme (e.g. javascript:): render as plain text.
            } else out.push(url.startsWith('/')
                ? <Link key={key} href={url} className={linkClass}>{m[3]}</Link>
                : <a key={key} href={url} target="_blank" rel="noreferrer" className={linkClass}>{m[3]}</a>);
        } else if (m[5] !== undefined) {
            out.push(<strong key={key}>{m[5]}</strong>);
        } else {
            out.push(<em key={key}>{m[6]}</em>);
        }
        last = m.index! + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
}

export default function RichText({ text, knownIds }: { text: string; knownIds: Set<string> }) {
    const paragraphs = text.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
    return (
        <div className="space-y-3 leading-relaxed">
            {paragraphs.map((p, i) => <p key={i}>{inline(p, knownIds).map((n, j) => <Fragment key={j}>{n}</Fragment>)}</p>)}
        </div>
    );
}
