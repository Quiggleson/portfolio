import type { Metadata } from "next";
import RichText, { noteHref } from "../components/rich-text";
import { formatRange, getContentGraph, slugify } from "../lib/content";
import ProjectsView, { ProjectItem } from "./projects-view";

export const metadata: Metadata = {
    title: "Projects · Robert Quigley",
    description: "Work, school, things I've built, and side quests along the way.",
};

const basePath = process.env.NEXT_PUBLIC_ROOT_PATH ?? '';

export default function Projects() {
    const { nodes, byId, backlinks } = getContentGraph();
    const knownIds = new Set(Object.keys(byId));

    const items: ProjectItem[] = nodes.map((node) => {
        // Outgoing links and backlinks, excluding secret notes so they stay secret.
        const connected = [...node.outgoing, ...(backlinks[node.id] ?? [])]
            .filter((id, i, all) => all.indexOf(id) === i && id !== node.id)
            .map((id) => byId[id])
            .filter((n) => n && n.status !== 'hidden');

        return {
            id: node.id,
            title: node.title,
            kind: node.kind,
            status: node.status,
            unlock: node.unlock,
            points: node.points,
            dateLabel: formatRange(node.start, node.end),
            image: node.image ? `${basePath}/${node.image}` : undefined,
            placeholder: node.placeholder,
            tools: node.tools.map((name) => ({ name, href: knownIds.has(slugify(name)) ? noteHref(slugify(name)) : undefined })),
            team: node.team,
            links: node.links,
            connections: connected.map((n) => ({ id: n.id, title: n.title })),
            body: node.body ? <RichText text={node.body} knownIds={knownIds} /> : null,
        };
    });

    return (
        <main className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:pt-12">
            <header className="mb-6">
                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Projects</h1>
                <p className="mt-2 text-lg text-muted-foreground">
                    Work, school, things I&apos;ve built, and side quests along the way.
                </p>
            </header>
            <ProjectsView items={items} />
        </main>
    );
}
