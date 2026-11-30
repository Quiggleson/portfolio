// The 3SAT analyzer predates the theme system and uses its own legacy palette,
// so it always renders with the light theme tokens.
export default function SatLayout({ children }: { children: React.ReactNode }) {
    return (
        <div data-theme="light" className="h-full bg-sat-bg text-black">
            {children}
        </div>
    );
}
