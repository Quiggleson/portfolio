// Achievement-flavored building blocks for the projects page (badge, XP pill, toast).
// Original designs; the "achievement unlocked" idea is the nod, not any console's look.

import { ReactNode } from "react";
import type { NodeKind, NodeStatus } from "../lib/content/parse";

const svg = {
    width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
};

export function KindIcon({ kind }: { kind: NodeKind }) {
    if (kind === 'professional') {
        return <svg {...svg}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></svg>;
    }
    if (kind === 'project') {
        return <svg {...svg}><path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" /></svg>;
    }
    return <svg {...svg}><path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z" /></svg>;
}

export function TrophyIcon({ size = 22 }: { size?: number }) {
    return (
        <svg {...svg} width={size} height={size}>
            <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5l.5 4h-6z" />
        </svg>
    );
}

function LockIcon() {
    return <svg {...svg}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
}

/** Round badge: kind icon when unlocked, lock when locked, ? when hidden. */
export function Badge({ kind, status, pop = false }: { kind: NodeKind; status: NodeStatus; pop?: boolean }) {
    const base = "grid size-12 place-items-center rounded-full sm:size-14";
    if (status === 'locked') {
        return <div className={`${base} border-2 border-dashed border-muted-foreground/40 bg-muted text-muted-foreground`}><LockIcon /></div>;
    }
    if (status === 'hidden') {
        return <div className={`${base} border-2 border-dashed border-primary/50 bg-secondary text-xl font-black text-secondary-foreground`}>?</div>;
    }
    const ring = status === 'in-progress'
        ? 'ring-2 ring-primary/60 ring-offset-2 ring-offset-surface [background:conic-gradient(rgb(var(--primary))_0_60%,rgb(var(--muted))_60%_100%)]'
        : 'bg-gradient-to-br from-accent to-primary ring-2 ring-accent/40 ring-offset-2 ring-offset-surface';
    return (
        <div className={`${base} ${ring} p-[3px] ${pop ? 'animate-badgePop' : ''}`}>
            <div className="grid size-full place-items-center rounded-full bg-surface text-foreground">
                <KindIcon kind={kind} />
            </div>
        </div>
    );
}

export function XpPill({ points, status }: { points: number; status: NodeStatus }) {
    if (status === 'locked') {
        return <span className="whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">{points} XP</span>;
    }
    if (status === 'hidden') {
        return <span className="whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">? XP</span>;
    }
    if (status === 'in-progress') {
        return <span className="whitespace-nowrap rounded-full border border-primary/40 px-2.5 py-1 text-xs font-bold text-primary">{points} XP</span>;
    }
    return <span className="whitespace-nowrap rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold text-accent">+{points} XP</span>;
}

const CHIP_TONES = {
    secondary: 'bg-secondary text-secondary-foreground',
    accent: 'bg-accent/15 text-accent',
    interactive: 'bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground',
};

export function Chip({ children, tone = 'secondary' }: { children: ReactNode; tone?: keyof typeof CHIP_TONES }) {
    return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold normal-case tracking-normal ${CHIP_TONES[tone]}`}>{children}</span>;
}

export interface ToastData { title: string; detail: string; points: number }

/** "Achievement unlocked" toast, bottom center. */
export function AchievementToast({ toast, leaving }: { toast: ToastData; leaving: boolean }) {
    return (
        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
            <div className={`flex max-w-md items-center gap-3 rounded-2xl border border-accent/40 bg-surface/95 py-2.5 pl-2.5 pr-4 text-surface-foreground shadow-2xl backdrop-blur ${leaving ? 'animate-toastOut' : 'animate-toastIn'}`}>
                <div className="grid size-11 shrink-0 animate-badgePop place-items-center rounded-full bg-gradient-to-br from-accent to-primary text-white">
                    <TrophyIcon />
                </div>
                <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-accent">Achievement unlocked</div>
                    <div className="truncate font-bold leading-tight">{toast.title}</div>
                    <div className="truncate text-xs text-muted-foreground">{toast.detail}</div>
                </div>
                <div className="ml-1 shrink-0 text-sm font-black text-accent">+{toast.points}</div>
            </div>
        </div>
    );
}
