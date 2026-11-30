'use client';

import Link from "next/link";
import { Fragment, ReactNode, useEffect, useState } from "react";
import Panel from "../components/panel";
import { linkClass } from "../components/links";
import NoteLink from "../components/note-link";
import type { NodeKind } from "../lib/content/parse";

export interface ProjectItem {
    id: string;
    title: string;
    kind: NodeKind;
    summary: string;
    dateLabel: string;
    image?: string;
    /** noteId set when a note exists for the tool. */
    tools: { name: string; noteId?: string }[];
    team: { name: string; url?: string }[];
    links: { label: string; url: string }[];
    related: { id: string; title: string }[];
    body: ReactNode;
}

type Filter = 'all' | NodeKind;

const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'professional', label: 'Professional' },
    { id: 'project', label: 'Projects' },
    { id: 'hobby', label: 'Side quests' },
];

export default function ProjectsView({ items }: { items: ProjectItem[] }) {
    const [filter, setFilter] = useState<Filter>('all');

    // Deep link to a note outside the current filter: switch to All so it's visible.
    useEffect(() => {
        const onHash = () => {
            const item = items.find((i) => i.id === decodeURIComponent(window.location.hash.slice(1)));
            if (item && filter !== 'all' && item.kind !== filter) setFilter('all');
        };
        onHash();
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, [items, filter]);

    const visible = items.filter((i) => filter === 'all' || i.kind === filter);

    return (
        <>
            <div role="tablist" aria-label="Filter" className="mb-8 flex gap-6 overflow-x-auto border-b border-border px-2 sm:px-0">
                {FILTERS.map((f) => {
                    const active = filter === f.id;
                    return (
                        <button
                            key={f.id}
                            role="tab"
                            aria-selected={active}
                            onClick={() => setFilter(f.id)}
                            className={`-mb-px whitespace-nowrap border-b-2 py-2 text-lg ${active ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                        >
                            {f.label}
                        </button>
                    );
                })}
            </div>

            <ul className="space-y-[5vh]">
                {visible.map((item) => (
                    <li key={item.id}>
                        <Panel
                            id={item.id}
                            image={item.image}
                            window={item.image ? 'lg' : 'none'}
                            eyebrow={item.dateLabel || undefined}
                            title={item.title}
                            subtitle={item.summary || undefined}
                        >
                            <Details item={item} />
                        </Panel>
                    </li>
                ))}
            </ul>
        </>
    );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex gap-2">
            <span className="shrink-0">{label} -</span>
            <span>{children}</span>
        </div>
    );
}

function List<T>({ items, render }: { items: T[]; render: (item: T) => ReactNode }) {
    return <>{items.map((item, i) => <Fragment key={i}>{i > 0 && ', '}{render(item)}</Fragment>)}</>;
}

function Details({ item }: { item: ProjectItem }) {
    return (
        <div className="space-y-3 text-lg">
            {item.body}
            <div className="space-y-1">
                {item.tools.length > 0 && (
                    <Row label="Tools">
                        <List items={item.tools} render={(t) => t.noteId ? <NoteLink id={t.noteId} className={linkClass}>{t.name}</NoteLink> : t.name} />
                    </Row>
                )}
                {item.team.length > 0 && (
                    <Row label="Team">
                        <List items={item.team} render={(p) => p.url ? <a href={p.url} target="_blank" rel="noreferrer" className={linkClass}>{p.name}</a> : p.name} />
                    </Row>
                )}
                {item.related.length > 0 && (
                    <Row label="Related">
                        <List items={item.related} render={(r) => <NoteLink id={r.id} className={linkClass}>{r.title}</NoteLink>} />
                    </Row>
                )}
                {item.links.length > 0 && (
                    <Row label="Links">
                        <List items={item.links} render={(l) => l.url.startsWith('/')
                            ? <Link href={l.url} className={linkClass}>{l.label}</Link>
                            : <a href={l.url} target="_blank" rel="noreferrer" className={linkClass}>{l.label}</a>} />
                    </Row>
                )}
            </div>
        </div>
    );
}
