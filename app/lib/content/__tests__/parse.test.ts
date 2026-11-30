import { extractWikilinks, formatRange, parseNode, recency, slugify, splitFrontmatter } from '../parse';

const note = (front: string, body = 'Body') => `---\n${front}\n---\n${body}\n`;

describe('splitFrontmatter', () => {
    it('separates YAML from the body', () => {
        const { data, body } = splitFrontmatter(note('title: Hi\npoints: 5', 'Hello\n\nWorld'));
        expect(data).toEqual({ title: 'Hi', points: 5 });
        expect(body).toBe('Hello\n\nWorld');
    });

    it('treats a file without frontmatter as all body', () => {
        expect(splitFrontmatter('just text')).toEqual({ data: {}, body: 'just text' });
    });

    it('handles a BOM and CRLF line endings', () => {
        const { data } = splitFrontmatter('﻿---\r\ntitle: Hi\r\n---\r\nBody');
        expect(data.title).toBe('Hi');
    });
});

describe('wikilinks', () => {
    it('slugifies targets, supports labels and headings, and dedupes', () => {
        expect(extractWikilinks('See [[Oakland University]], [[scribe|the app]], [[Scribe#API]] and [[Oakland University]].'))
            .toEqual(['oakland-university', 'scribe']);
    });

    it('slugify normalizes punctuation', () => {
        expect(slugify('  Next.js & Tailwind ')).toBe('next-js-tailwind');
    });
});

describe('parseNode', () => {
    it('parses a full note', () => {
        const node = parseNode('scribe', note(
            'title: Scribe\nkind: project\nsummary: Lecture notes\nstart: 2024-01\nend: present\ntools: [Python]\nteam:\n  - name: A\n    url: https://a.dev\n  - B\nlinks:\n  - label: GitHub\n    url: https://github.com',
            'Built at [[Oakland University]].',
        ));
        expect(node).toMatchObject({
            id: 'scribe', title: 'Scribe', kind: 'project', summary: 'Lecture notes', start: '2024-01', end: 'present',
            tools: ['Python'], team: [{ name: 'A', url: 'https://a.dev' }, { name: 'B' }],
            links: [{ label: 'GitHub', url: 'https://github.com' }], featured: false, outgoing: ['oakland-university'],
        });
    });

    it('reads the featured flag', () => {
        expect(parseNode('x', note('title: X\nkind: project\nfeatured: true')).featured).toBe(true);
    });

    it('accepts a bare year (YAML number) as a date', () => {
        expect(parseNode('x', note('title: X\nkind: hobby\nstart: 2023')).start).toBe('2023');
    });

    it.each([
        ['kind: project', '"title" is required'],
        ['title: X', '"kind" must be one of'],
        ['title: X\nkind: nope', '"kind" must be one of'],
        ['title: X\nkind: hobby\nstart: 24-01', '"start" must look like'],
        ['title: X\nkind: hobby\nstart: 2024-13', '"start" must look like'],
        ['title: X\nkind: hobby\ntools: Python', '"tools" must be a list'],
        ['title: X\nkind: hobby\nlinks:\n  - label: Only label', 'needs a label and url'],
    ])('rejects bad data: %s', (front, message) => {
        expect(() => parseNode('x', note(front))).toThrow(message);
    });
});

describe('dates', () => {
    it('formats ranges', () => {
        expect(formatRange('2024-01', '2024-04')).toBe('Jan 2024 – Apr 2024');
        expect(formatRange('2023', 'present')).toBe('2023 – Present');
        expect(formatRange(undefined, '2024')).toBe('2024');
        expect(formatRange()).toBe('');
    });

    it('sorts ongoing work first', () => {
        const items = [{ start: '2023', end: '2023' }, { start: '2024-01', end: 'present' }, { start: '2024-01', end: '2024-04' }];
        const sorted = [...items].sort((a, b) => recency(b).localeCompare(recency(a)));
        expect(sorted.map((i) => i.end)).toEqual(['present', '2024-04', '2023']);
    });

    it('treats a bare end year as December of that year', () => {
        expect(recency({ end: '2024' }) > recency({ end: '2024-04' })).toBe(true);
        expect(recency({ end: '2024' }) < recency({ end: '2025-01' })).toBe(true);
    });
});
