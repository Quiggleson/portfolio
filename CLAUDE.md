# CLAUDE.md

## Design direction

- **Don't gamify the site.** No XP, points, levels, progress bars, unlock conditions, locked or secret items, or "achievement unlocked" pop-ups for visitors. Robert will define what "achievements" means for this site himself; don't infer it from video game conventions.
- **Avoid the generic template look.** No rounded cards with shadows everywhere, pill/chip tags, icon badges, gradients, ALL-CAPS letter-spaced labels or heavy black-weight headings. Stay close to the original site: full-width parallax image strips, flat bars, normal-weight text, no expand/collapse icons (the bar itself is the toggle).
- Build sections from the shared `Panel` component (`app/components/panel.tsx`) so restyling one file updates the whole site.
- The home page is a fixed `Stage` (backdrop: drifting grey shapes plus a faint climbing graph) with `Scene`s in front that fade in and out as you scroll (`app/components/stage.tsx`, `scene.tsx`). Text floats on the stage, never in boxes; greys only, no color. Scroll-driven components share one listener in `app/components/scroll-root.ts`. Scrolling there is native, never hijacked (a paging version felt wrong, and Nielsen Norman Group's testing finds scrolljacking disorienting): each `Scene` is taller than the screen and pins its text on the reading line (`READING_LINE` in `scroll-root.ts`, 40% from the top) for most of a screen of scrolling. How a section's end is marked is an open experiment with three variants, `light`, `milestones` and `chapters` (`app/components/scroll-variant.tsx`; pick with `?scroll=` or the switcher on the dev site). Don't add scroll-snap, smooth-scroll libraries or scroll hijacking.
- Use the semantic theme colors (`bg-surface`, `text-muted-foreground`, `text-primary`, ...) defined in `app/globals.css`, never raw colors (the 3SAT tool's legacy `sat-*` palette is the exception).

## Runtime gotcha: Cloudflare Workers have no filesystem

The site deploys to Cloudflare Workers via OpenNext, where `fs` doesn't exist at request time, even for pages Next prerenders. Never read files at runtime. Notes in `content/*.md` are bundled into `app/lib/content/notes.generated.ts` by `scripts/content.mjs`, which `next.config.mjs` runs on every dev/build. To test the real runtime: `npx opennextjs-cloudflare build && npx wrangler dev`.

## Dev site

`npm run deploy:dev` builds with `NEXT_PUBLIC_SITE_ENV=dev` and deploys the `dev` environment in `wrangler.jsonc`: a separate Worker (`portfolio-dev`) on `dev.quiggleson.com`, marked "dev" in the nav and kept out of search results. `npm run deploy` is production (`quiggleson.com`); never deploy production without Robert asking.

The Cloudflare token must be the `CLOUDFLARE_API_TOKEN` environment variable, not a network secret for `api.cloudflare.com`: wrangler uploads assets with a short-lived upload token in the `Authorization` header, and a network secret overwrites that header, so asset uploads fail with 401.

## Dependencies

Before recommending or adding any package, check it first:

- **Vulnerabilities:** run `npm audit` after installing, and check its dependency tree too (e.g. a package pinning an old, vulnerable version of something else).
- **Maintenance:** check when it was last published (`npm view <pkg> time.modified`) and whether it's still actively maintained. Prefer an actively maintained alternative, or a few lines of our own code, over a stale package.
- Say what you found and why you picked it when proposing the package.
