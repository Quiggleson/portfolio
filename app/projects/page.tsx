import type { Metadata } from "next";
import { noteHref } from "../components/links";
import RichText from "../components/rich-text";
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
        // Notes this one links to, plus notes that link here.
        const related = [...node.outgoing, ...(backlinks[node.id] ?? [])]
            .filter((id, i, all) => all.indexOf(id) === i && id !== node.id)
            .map((id) => byId[id])
            .filter(Boolean);

        return {
            id: node.id,
            title: node.title,
            kind: node.kind,
            summary: node.summary,
            dateLabel: formatRange(node.start, node.end),
            image: node.image ? `${basePath}/${node.image}` : undefined,
            tools: node.tools.map((name) => ({ name, href: knownIds.has(slugify(name)) ? noteHref(slugify(name)) : undefined })),
            team: node.team,
            links: node.links,
            related: related.map((n) => ({ id: n.id, title: n.title })),
            body: node.body ? <RichText text={node.body} knownIds={knownIds} /> : null,
        };
    });

    return (
        <main className="mx-auto w-full max-w-5xl pb-[20vh] pt-4 sm:w-[90vw]">
            <header className="mb-6 px-2 sm:px-0">
                <h1 className="text-3xl">Projects</h1>
                <p className="text-xl text-muted-foreground">Work, school, things I&apos;ve built, and side quests along the way.</p>
            </header>
            <ProjectsView items={items} />
        </main>
    );
}
