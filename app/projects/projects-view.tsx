'use client';

import Link from "next/link";
import { ReactNode, useEffect, useRef, useState } from "react";
import Panel from "../components/panel";
import type { NodeKind, NodeStatus } from "../lib/content/parse";
import { AchievementToast, Badge, Chip, ToastData, XpPill } from "./achievement";

export interface ProjectItem {
    id: string;
    title: string;
    kind: NodeKind;
    status: NodeStatus;
    unlock: string;
    points: number;
    dateLabel: string;
    image?: string;
    placeholder: boolean;
    tools: { name: string; href?: string }[];
    team: { name: string; url?: string }[];
    links: { label: string; url: string }[];
    connections: { id: string; title: string }[];
    body: ReactNode;
}

type Filter = 'all' | NodeKind;

const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'professional', label: 'Professional' },
    { id: 'project', label: 'Projects' },
    { id: 'hobby', label: 'Hobbies' },
];

const KIND_LABEL: Record<NodeKind, string> = { professional: 'Professional', project: 'Project', hobby: 'Hobby' };

const WELCOME: ToastData = { title: 'Curious Visitor', detail: 'Opened the projects page', points: 10 };
const WELCOME_KEY = 'achievement:curious-visitor';

export default function ProjectsView({ items }: { items: ProjectItem[] }) {
    const [filter, setFilter] = useState<Filter>('all');
    const [revealed, setRevealed] = useState<Set<string>>(new Set());
    const [toast, setToast] = useState<ToastData | null>(null);
    const [leaving, setLeaving] = useState(false);
    const timers = useRef<number[]>([]);

    function showToast(data: ToastData) {
        timers.current.forEach(clearTimeout);
        setLeaving(false);
        setToast(data);
        timers.current = [
            window.setTimeout(() => setLeaving(true), 4200),
            window.setTimeout(() => setToast(null), 4600),
        ];
    }

    // Once per browser session, award the visitor an achievement of their own.
    useEffect(() => {
        let seen = false;
        try {
            seen = sessionStorage.getItem(WELCOME_KEY) === '1';
            sessionStorage.setItem(WELCOME_KEY, '1');
        } catch {
            // Storage unavailable: show it anyway.
        }
        const t = seen ? undefined : window.setTimeout(() => showToast(WELCOME), 900);
        const pending = timers.current;
        return () => {
            if (t) clearTimeout(t);
            pending.forEach(clearTimeout);
        };
    }, []);

    // Deep link to a note outside the current filter: switch to All so it's visible.
    useEffect(() => {
        const onHash = () => {
            const id = decodeURIComponent(window.location.hash.slice(1));
            const item = items.find((i) => i.id === id);
            if (item && filter !== 'all' && item.kind !== filter) setFilter('all');
        };
        onHash();
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, [items, filter]);

    const isUnlocked = (i: ProjectItem) => i.status === 'unlocked' || i.status === 'hidden';
    const earned = items.filter(isUnlocked).reduce((sum, i) => sum + i.points, 0);
    const possible = items.reduce((sum, i) => sum + i.points, 0);
    const unlockedCount = items.filter(isUnlocked).length;
    const pct = possible ? Math.round((earned / possible) * 100) : 0;

    const rank = (i: ProjectItem) => (i.status === 'hidden' ? 2 : i.status === 'locked' ? 1 : 0);
    const visible = items
        .filter((i) => filter === 'all' || i.kind === filter)
        .sort((a, b) => rank(a) - rank(b)); // stable: keeps newest-first within each group

    function reveal(item: ProjectItem) {
        setRevealed((prev) => new Set(prev).add(item.id));
        showToast({ title: item.title, detail: 'Secret achievement found', points: item.points });
    }

    return (
        <>
            <section aria-label="Progress" className="mb-6 rounded-2xl border border-border bg-surface p-4 text-surface-foreground shadow-sm sm:p-5">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Total XP</div>
                        <div className="text-3xl font-black tabular-nums">
                            <span className="text-accent">{earned}</span>
                            <span className="text-lg text-muted-foreground"> / {possible}</span>
                        </div>
                    </div>
                    <div className="text-right text-sm text-muted-foreground">
                        <span className="font-bold text-foreground">{unlockedCount}</span> of {items.length} unlocked
                    </div>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Achievement progress">
                    <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-1000" style={{ width: `${pct}%` }} />
                </div>
            </section>

            <div role="tablist" aria-label="Filter" className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1">
                {FILTERS.map((f) => {
                    const count = f.id === 'all' ? items.length : items.filter((i) => i.kind === f.id).length;
                    const active = filter === f.id;
                    return (
                        <button
                            key={f.id}
                            role="tab"
                            aria-selected={active}
                            onClick={() => setFilter(f.id)}
                            className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-sm font-semibold sm:px-3 transition-colors ${active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                        >
                            {f.label}
                            <span className={`hidden text-xs sm:inline ${active ? 'opacity-80' : 'opacity-60'}`}>{count}</span>
                        </button>
                    );
                })}
            </div>

            <ul className="space-y-4">
                {visible.map((item) => {
                    const secret = item.status === 'hidden' && !revealed.has(item.id);
                    const status: NodeStatus = item.status === 'hidden' && !secret ? 'unlocked' : item.status;
                    return (
                        <li key={item.id}>
                            {secret ? (
                                <div
                                    role="button"
                                    tabIndex={0}
                                    aria-label="Hidden achievement. Reveal it."
                                    onClick={() => reveal(item)}
                                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(item); } }}
                                    className="block w-full cursor-pointer rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    <Panel
                                        icon={<Badge kind={item.kind} status="hidden" />}
                                        eyebrow={<span>Secret</span>}
                                        title="Hidden achievement"
                                        subtitle="Keep exploring to unlock this one. Or just click it."
                                        aside={<XpPill points={item.points} status="hidden" />}
                                        className="border-dashed"
                                    />
                                </div>
                            ) : (
                                <Panel
                                    id={item.id}
                                    image={item.image}
                                    window={item.image ? 'md' : 'none'}
                                    muted={item.status === 'locked'}
                                    icon={<Badge kind={item.kind} status={status} pop={item.status === 'hidden'} />}
                                    eyebrow={<>
                                        <span>{KIND_LABEL[item.kind]}</span>
                                        {item.dateLabel && <span aria-hidden>·</span>}
                                        {item.dateLabel && <span>{item.dateLabel}</span>}
                                        {item.status === 'in-progress' && <Chip>In progress</Chip>}
                                        {item.status === 'locked' && <Chip>Locked</Chip>}
                                        {item.placeholder && <Chip tone="accent">Placeholder</Chip>}
                                    </>}
                                    title={item.title}
                                    subtitle={item.unlock}
                                    aside={<XpPill points={item.points} status={status} />}
                                >
                                    <Details item={item} />
                                </Panel>
                            )}
                        </li>
                    );
                })}
            </ul>

            {toast && <AchievementToast toast={toast} leaving={leaving} />}
        </>
    );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <div className="mb-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">{label}</div>
            <div className="flex flex-wrap gap-2">{children}</div>
        </div>
    );
}

const pillLink = "inline-flex items-center rounded-full border border-border px-3 py-1 text-sm font-semibold hover:border-primary hover:text-primary";

function Details({ item }: { item: ProjectItem }) {
    return (
        <div className="space-y-4">
            {item.body}
            {item.tools.length > 0 && (
                <Section label="Tools">
                    {item.tools.map((t) => t.href
                        ? <Link key={t.name} href={t.href}><Chip tone="interactive">{t.name}</Chip></Link>
                        : <Chip key={t.name}>{t.name}</Chip>)}
                </Section>
            )}
            {item.team.length > 0 && (
                <Section label="Team">
                    {item.team.map((p) => p.url
                        ? <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className={pillLink}>{p.name}</a>
                        : <span key={p.name} className={pillLink}>{p.name}</span>)}
                </Section>
            )}
            {item.connections.length > 0 && (
                <Section label="Connected">
                    {item.connections.map((c) => (
                        <Link key={c.id} href={`/projects#${c.id}`} className={pillLink}>
                            <span aria-hidden className="mr-1.5 text-primary">◆</span>{c.title}
                        </Link>
                    ))}
                </Section>
            )}
            {item.links.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                    {item.links.map((l) => l.url.startsWith('/')
                        ? <Link key={l.url} href={l.url} className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:opacity-90">{l.label}</Link>
                        : <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:opacity-90">{l.label} ↗</a>)}
                </div>
            )}
        </div>
    );
}
