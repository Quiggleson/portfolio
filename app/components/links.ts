// Shared link helpers. Kept separate from rich-text.tsx so client components can import them
// without pulling the content parser (and the yaml library) into the browser bundle.

export const linkClass = "text-primary underline underline-offset-2 hover:opacity-75";

/** Where a note lives on the site. Every note is on /projects for now. */
export function noteHref(id: string) {
    return `/projects#${id}`;
}
