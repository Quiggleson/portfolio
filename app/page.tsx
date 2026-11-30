import Image from "next/image";
import Link from "next/link";
import purplePic from '../public/powered_by_purple.png'
import Panel from "./components/panel";
import { linkClass, noteHref } from "./components/rich-text";
import { getContentGraph } from "./lib/content";

const basePath = process.env.NEXT_PUBLIC_ROOT_PATH ?? '';

// Placeholder home page: same content as before, now built from the shared Panel.
// The scroll-driven redesign comes next.
export default function Home() {
  const { nodes } = getContentGraph();
  const featured = nodes.filter((n) => n.kind === 'project' && n.status !== 'hidden' && n.status !== 'locked');

  const sections = [
    {
      id: 'projects',
      image: 'projects_preview.png',
      title: 'Projects',
      subtitle: "Work, school, things I've built, and side quests",
      links: [
        { label: 'All projects', href: '/projects' },
        ...featured.map((n) => ({ label: n.title, href: noteHref(n.id) })),
      ],
    },
    {
      id: '3sat',
      image: '3sat_preview.png',
      title: '3SAT Analyzer',
      subtitle: 'A tool to analyze generic instances of 3SAT',
      links: [
        { label: 'Open the analyzer', href: '/sat' },
        { label: 'Docs', href: '/sat/docs' },
      ],
    },
  ];

  return (
    <div>
      <section className="grid h-[70vh] place-content-center px-4 text-center">
        <h1 className="text-6xl font-black tracking-tight sm:text-7xl">Welcome!</h1>
        <p className="mt-3 text-lg text-muted-foreground">This website houses a collection of things I find cool.</p>
        <p className="text-lg text-muted-foreground">Open any section below to learn more.</p>
      </section>

      <div className="mx-auto max-w-5xl space-y-6 px-4 pb-16">
        {sections.map((s) => (
          <Panel key={s.id} image={`${basePath}/${s.image}`} window="lg" title={s.title} subtitle={s.subtitle}>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {s.links.map((l) => (
                <li key={l.href}><Link href={l.href} className={linkClass}>{l.label}</Link></li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>

      <footer className="flex justify-center pb-10">
        <a href="https://web.archive.org/web/20170413205801/http://purple.com/" target="_blank" rel="noreferrer">
          <Image width="88" height="31" alt="powered by purple" src={purplePic} />
        </a>
      </footer>
    </div>
  );
}
