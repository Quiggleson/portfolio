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
        <header className="sticky top-0 z-50 h-14 min-h-14 w-full overflow-x-auto border-b border-border bg-surface text-surface-foreground">
            <nav className="flex h-full min-w-max items-center gap-1 px-3 sm:gap-3 sm:pr-5">
                <Link href="/" className="mr-auto whitespace-nowrap rounded p-2 hover:bg-muted">
                    Robert Quigley
                    {process.env.NEXT_PUBLIC_SITE_ENV === 'dev' && <span className="ml-2 text-muted-foreground">dev</span>}
                </Link>
                {links.map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        aria-current={isActive(link.href) ? 'page' : undefined}
                        className={`whitespace-nowrap rounded p-2 hover:bg-muted ${isActive(link.href) ? 'underline underline-offset-4' : ''}`}
                    >
                        {link.name}
                    </Link>
                ))}
                <ThemeMenu />
            </nav>
        </header>
    );
}
