import Image from "next/image";
import Link from "next/link";
import purplePic from '../public/powered_by_purple.png'
import NoteLink from "./components/note-link";
import Scene from "./components/scene";
import SmoothScroll from "./components/smooth-scroll";
import Stage from "./components/stage";
import { getContentGraph } from "./lib/content";

// The home page: a fixed Stage in the back, Scenes that fade in and out in front of it.
// Lines marked "Placeholder" are waiting for Robert's own words.

const label = "mb-6 text-lg text-muted-foreground";
const quiet = "underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-foreground";

export default function Home() {
  const { nodes } = getContentGraph();
  const featured = nodes.filter((n) => n.featured);
  const sideQuests = nodes.filter((n) => n.kind === 'hobby');

  return (
    <div className="relative">
      <Stage />
      <SmoothScroll snapSelector="[data-scene]" />

      <div className="relative z-10">
        <Scene hint={
          <div aria-hidden className="flex flex-col items-center gap-1 text-muted-foreground">
            <span>scroll</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-bounce motion-reduce:animate-none">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        }>
          <h1 className="text-6xl font-bold sm:text-7xl">Welcome!</h1>
          <p className="mt-4 text-xl text-muted-foreground">
            I&apos;m Robert. This website houses a collection of things I find cool.
          </p>
        </Scene>

        <Scene>
          <p className={label}>What I do</p>
          <p className="text-3xl leading-snug sm:text-4xl">
            Placeholder: a sentence or two about the work you do and what you&apos;re good at.
          </p>
        </Scene>

        <Scene>
          <p className={label}>Things I&apos;ve built</p>
          <ul className="space-y-8">
            {featured.map((n) => (
              <li key={n.id}>
                <NoteLink id={n.id} className={`text-3xl sm:text-4xl ${quiet}`}>{n.title}</NoteLink>
                {n.summary && <p className="mt-1 text-lg text-muted-foreground">{n.summary}</p>}
              </li>
            ))}
          </ul>
          <Link href="/projects" className={`mt-10 inline-block text-lg ${quiet}`}>See everything →</Link>
        </Scene>

        <Scene>
          <p className={label}>Side quests</p>
          <ul className="space-y-6">
            {sideQuests.map((n) => (
              <li key={n.id}>
                <NoteLink id={n.id} className={`text-2xl sm:text-3xl ${quiet}`}>{n.title}</NoteLink>
                {n.summary && <p className="mt-1 text-lg text-muted-foreground">{n.summary}</p>}
              </li>
            ))}
          </ul>
        </Scene>

        <Scene>
          <p className={label}>How I think</p>
          <p className="text-3xl leading-snug sm:text-4xl">
            Placeholder: one idea you believe about building things, or working with people.
          </p>
        </Scene>

        <Scene>
          <p className={label}>Say hi</p>
          <ul className="flex flex-wrap items-baseline justify-center gap-x-10 gap-y-4 text-2xl sm:text-3xl">
            <li><a href="https://github.com/Quiggleson" target="_blank" rel="noreferrer" className={quiet}>GitHub</a></li>
            <li className="text-muted-foreground">LinkedIn (placeholder)</li>
            <li className="text-muted-foreground">Email (placeholder)</li>
          </ul>
        </Scene>

        <footer className="flex justify-center pb-16 pt-8">
          <a href="https://web.archive.org/web/20170413205801/http://purple.com/" target="_blank" rel="noreferrer">
            <Image width="88" height="31" alt="powered by purple" src={purplePic} />
          </a>
        </footer>
      </div>
    </div>
  );
}
