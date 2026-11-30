// Loads the content vault from /content at build time (server components only).
// Every note is a node; every [[wikilink]] is an edge. Backlinks are computed here,
// which is what a future graph explorer will be built on.

import fs from 'node:fs';
import path from 'node:path';
import { ContentNode, parseNode, recency, slugify } from './parse';

export * from './parse';

const CONTENT_DIR = path.join(process.cwd(), 'content');

export interface ContentGraph {
    nodes: ContentNode[];
    byId: Record<string, ContentNode>;
    /** id -> ids of notes that link to it. */
    backlinks: Record<string, string[]>;
}

let cached: ContentGraph | undefined;

export function getContentGraph(): ContentGraph {
    if (cached && process.env.NODE_ENV === 'production') return cached;

    // Files starting with _ (like _template.md) are ignored.
    const files = fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith('.md') && !f.startsWith('_'));
    const nodes = files.map((file) => {
        const id = slugify(file.replace(/\.md$/, ''));
        try {
            return parseNode(id, fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'));
        } catch (err) {
            throw new Error(`content/${file}: ${(err as Error).message}`);
        }
    });

    nodes.sort((a, b) => recency(b).localeCompare(recency(a)));

    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const backlinks: Record<string, string[]> = {};
    for (const node of nodes) {
        for (const target of node.outgoing) {
            (backlinks[target] ??= []).push(node.id);
        }
    }

    cached = { nodes, byId, backlinks };
    return cached;
}
