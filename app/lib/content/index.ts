// The content vault: every note in /content is a node, every [[wikilink]] an edge.
// Notes are bundled into notes.generated.ts at build time by scripts/content.mjs
// (Cloudflare Workers have no filesystem). Backlinks are computed here, which is what
// a future graph explorer will be built on.

import notes from './notes.generated';
import { ContentNode, parseNode, recency, slugify } from './parse';

export * from './parse';

export interface ContentGraph {
    nodes: ContentNode[];
    byId: Record<string, ContentNode>;
    /** id -> ids of notes that link to it. */
    backlinks: Record<string, string[]>;
}

let cached: ContentGraph | undefined;

export function getContentGraph(): ContentGraph {
    if (cached && process.env.NODE_ENV === 'production') return cached;

    const nodes = Object.entries(notes).map(([file, source]) => {
        try {
            return parseNode(slugify(file.replace(/\.md$/, '')), source);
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
