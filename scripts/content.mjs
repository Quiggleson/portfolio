// Bundles content/*.md into app/lib/content/notes.generated.ts.
//
// Cloudflare Workers have no filesystem, so notes can't be read from disk at request time.
// next.config.mjs runs this before every dev/build, and in dev it re-runs on every change
// to content/ so edits show up live. Run it directly with `npm run content`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content');
const target = path.join(root, 'app/lib/content/notes.generated.ts');

export function generateContent() {
    // Files starting with _ (like _template.md) are ignored.
    const files = fs.readdirSync(contentDir).filter((f) => f.endsWith('.md') && !f.startsWith('_')).sort();
    const notes = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(contentDir, f), 'utf8')]));
    const out = `// Generated from content/*.md by scripts/content.mjs. Do not edit.\n\nconst notes: Record<string, string> = ${JSON.stringify(notes, null, 2)};\n\nexport default notes;\n`;
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== out) fs.writeFileSync(target, out);
}

export function watchContent() {
    if (globalThis.__contentWatcher) return;
    globalThis.__contentWatcher = fs.watch(contentDir, () => {
        try {
            generateContent();
        } catch (err) {
            console.error('[content]', err);
        }
    });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) generateContent();
