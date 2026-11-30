// Parsing for the content vault (content/*.md).
//
// Each note is markdown with a YAML frontmatter header, Obsidian style:
//
//   ---
//   title: Scribe
//   kind: project
//   ...
//   ---
//   Body text with [[wikilinks]] to other notes.
//
// Pure functions only (no fs), so they're easy to test.

import { parse as parseYaml } from 'yaml';

export const NODE_KINDS = ['professional', 'project', 'hobby'] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

// unlocked: done. in-progress: underway. locked: not done yet (shown greyed out).
// hidden: a secret achievement, shown as "???" until clicked.
export const NODE_STATUSES = ['unlocked', 'in-progress', 'locked', 'hidden'] as const;
export type NodeStatus = (typeof NODE_STATUSES)[number];

export interface LinkRef { label: string; url: string }
export interface Person { name: string; url?: string }

export interface ContentNode {
    id: string;
    title: string;
    kind: NodeKind;
    status: NodeStatus;
    /** One line, phrased like an achievement's unlock condition. */
    unlock: string;
    points: number;
    /** 'YYYY' or 'YYYY-MM'. */
    start?: string;
    /** 'YYYY', 'YYYY-MM', or 'present'. */
    end?: string;
    /** File in /public. */
    image?: string;
    tools: string[];
    team: Person[];
    links: LinkRef[];
    /** Marks filler content that still needs the real story. */
    placeholder: boolean;
    body: string;
    /** Ids this note links to with [[wikilinks]] (deduplicated, in order). */
    outgoing: string[];
}

const FRONTMATTER = /^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/;

export function splitFrontmatter(source: string): { data: Record<string, unknown>; body: string } {
    const match = FRONTMATTER.exec(source);
    if (!match) return { data: {}, body: source.trim() };
    const data = parseYaml(match[1]) ?? {};
    if (typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('frontmatter must be a YAML mapping');
    }
    return { data: data as Record<string, unknown>, body: match[2].trim() };
}

/** Normalizes a wikilink target or file name to a note id: "Oakland University" -> "oakland-university". */
export function slugify(name: string): string {
    return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export const WIKILINK = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g;

export function extractWikilinks(text: string): string[] {
    const ids: string[] = [];
    for (const m of text.matchAll(WIKILINK)) {
        const id = slugify(m[1]);
        if (id && !ids.includes(id)) ids.push(id);
    }
    return ids;
}

function str(value: unknown): string | undefined {
    if (value === undefined || value === null || value === '') return undefined;
    return String(value).trim();
}

function list<T>(value: unknown, field: string, map: (item: unknown) => T): T[] {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) throw new Error(`"${field}" must be a list`);
    return value.map(map);
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string, fallback?: T): T {
    if ((value === undefined || value === null) && fallback) return fallback;
    if (allowed.includes(value as T)) return value as T;
    throw new Error(`"${field}" must be one of ${allowed.join(', ')} (got ${JSON.stringify(value)})`);
}

const DATE = /^\d{4}(-(0[1-9]|1[0-2]))?$/;

function date(value: unknown, field: string, allowPresent = false): string | undefined {
    const s = str(value);
    if (s === undefined) return undefined;
    if (allowPresent && s === 'present') return s;
    if (!DATE.test(s)) throw new Error(`"${field}" must look like 2024 or 2024-01${allowPresent ? ' or present' : ''}`);
    return s;
}

/** Parses one note. `id` comes from the file name. Throws with a readable message on bad data. */
export function parseNode(id: string, source: string): ContentNode {
    const { data, body } = splitFrontmatter(source);

    const title = str(data.title);
    if (!title) throw new Error('"title" is required');

    const points = data.points === undefined ? 0 : Number(data.points);
    if (!Number.isFinite(points) || points < 0) throw new Error('"points" must be a non-negative number');

    return {
        id,
        title,
        kind: oneOf(data.kind, NODE_KINDS, 'kind'),
        status: oneOf(data.status, NODE_STATUSES, 'status', 'unlocked'),
        unlock: str(data.unlock) ?? '',
        points,
        start: date(data.start, 'start'),
        end: date(data.end, 'end', true),
        image: str(data.image),
        tools: list(data.tools, 'tools', (t) => String(t)),
        team: list(data.team, 'team', (p) => {
            if (typeof p === 'string') return { name: p };
            const o = p as Record<string, unknown>;
            const name = str(o?.name);
            if (!name) throw new Error('each "team" entry needs a name');
            return { name, url: str(o.url) };
        }),
        links: list(data.links, 'links', (l) => {
            const o = l as Record<string, unknown>;
            const label = str(o?.label);
            const url = str(o?.url);
            if (!label || !url) throw new Error('each "links" entry needs a label and url');
            return { label, url };
        }),
        placeholder: data.placeholder === true,
        body,
        outgoing: extractWikilinks(body),
    };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(d: string): string {
    if (d === 'present') return 'Present';
    const [y, m] = d.split('-');
    return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
}

/** "Jan 2024 – Apr 2024", "2023 – Present", "2024". */
export function formatRange(start?: string, end?: string): string {
    if (!start && !end) return '';
    if (!start) return formatDate(end!);
    if (!end || end === start) return formatDate(start);
    return `${formatDate(start)} – ${formatDate(end)}`;
}

/** Sort key: most recent first; ongoing ('present') counts as newest. */
export function recency(node: Pick<ContentNode, 'start' | 'end'>): string {
    // Bare years compare as their last (for ends) or first (for starts) month.
    const pad = (d: string | undefined, month: string) => !d ? '0000-00' : d.length === 4 ? `${d}-${month}` : d;
    const end = node.end === 'present' ? '9999-99' : pad(node.end ?? node.start, '12');
    return `${end}|${pad(node.start, '01')}`;
}
