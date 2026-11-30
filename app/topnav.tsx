'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeMenu from "./theme/ThemeMenu";

const links = [
    { name: 'Home', href: '/' },
    { name: 'Projects', href: '/projects' },
    { name: '3SAT', href: '/sat' },
];

export default function TopNav() {
    const pathname = usePathname();
    const isActive = (href: string) => href === '/' ? pathname === '/' : pathname.startsWith(href);

    return (
        <header className="sticky top-0 z-50 h-14 min-h-14 w-full border-b border-border bg-surface/80 text-surface-foreground backdrop-blur">
            <nav className="mx-auto flex h-full max-w-5xl items-center gap-2 px-4">
                <Link href="/" className="mr-auto flex items-center gap-2 font-bold tracking-tight">
                    <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-primary text-sm text-primary-foreground">RQ</span>
                    <span className="hidden sm:inline">Robert Quigley</span>
                </Link>
                {links.map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        aria-current={isActive(link.href) ? 'page' : undefined}
                        className={
                            "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors " +
                            (isActive(link.href)
                                ? "bg-secondary text-secondary-foreground"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground")
                        }
                    >
                        {link.name}
                    </Link>
                ))}
                <ThemeMenu />
            </nav>
        </header>
    );
}
