# Agent Instructions

This repository is a personal portfolio for Sunny Kumar, built with Vite, React, and custom CSS.

## Development Commands
- `npm run dev`: Start the Vite development server (served under `/portfolio-2612/`, usually at http://localhost:5173/portfolio-2612/).
- `npm run build`: Build for production.
- `npm run preview`: Preview the production build locally.
- `npm test`: Run the resume parser / sync unit tests (`node --test`).
- `npm run sync:resume`: Sync `data.json` from the newest PDF in the public Drive folder (add `-- --dry-run` to preview, `-- --force` to re-sync, `-- --pdf <file>` to parse a local PDF).

## Deployment
- Free hosting via GitHub Actions → GitHub Pages (`.github/workflows/deploy.yml`) on every push to `main` (also supports manual `workflow_dispatch`).
- Live URL: https://codewithsunny17.github.io/portfolio-2612/
- `vite.config.js` sets `base: '/portfolio-2612/'`, so root-absolute asset links (e.g. `/favicon.svg`) are rewritten at build time.

## Resume Sync
- Google Drive folder (public): https://drive.google.com/drive/folders/1vr-aVn9isZesgSfqH7oqEz6m85gaQ4YM — the uploaded PDF with the newest timestamp wins.
- `.github/workflows/sync-resume.yml` polls the folder once daily at 1:49 PM IST (`19 8 * * *` UTC) — plus manual dispatch and sync-script/workflow changes. When a newer PDF appears it runs `scripts/sync-resume.mjs`, commits `data.json`, `index.html`, and `.resume-sync.json`, pushes to `main`, then dispatches `deploy.yml` (a `GITHUB_TOKEN` push does not trigger other workflows by itself).
- `scripts/resume-parser.mjs` parses the one-page LaTeX resume template (header, work experience, skills, education, links). It expects the sections `Work Experience`, `Skills`, `Education`; update the parser and `scripts/resume-sync.test.mjs` if the template changes.
- `scripts/sync-resume.mjs` replaces resume-driven fields (name, role, headline, email, phone, socials, metrics, experience companies/roles/products/locations/periods/summaries matching existing roles/highlights/tags, featured project, skills, education) and preserves editorial fields (tagline, intro/about with years refreshed, availability, location, theme). `.resume-sync.json` records the last synced Drive file ID/timestamp; delete it or pass `--force` to force a resync.
- Google Drive is polled by a daily schedule (not a push webhook) since the folder is public with no OAuth app; a resume uploaded after the daily check is picked up on the next day's run (or immediately via manual `workflow_dispatch`). GitHub cron is best-effort, so the daily run may start a few minutes late.

## Key Architecture
- **Tech Stack:** React (JSX), Vite, standard CSS.
- **Data Source:** `data.json` serves as the primary content source for the site.
- **UI Primitives:** Located in `src/components/ui/` (`button.jsx`, `badge.jsx`, `card.jsx`).
- **Entry Points:** `index.html` (theme bootstrap, fonts, favicon; viewport meta includes `viewport-fit=cover` for safe-area insets), `src/main.jsx` (app, orbital art, theme toggle, copy-email button, mount-time deep-link scroll alignment).
- **CSS:** Single stylesheet `style.css`; all design tokens live in `:root` and are overridden for light mode under `html[data-theme='light']`.

## Design System — "Orbital Glass"
- **Aesthetic:** Dark-first Liquid Glass. Deep ink background (`#08080a`) with ember/coral accent (`#ff8a68`, strong `#ffa78c`, hover `#e2603e`) and cool blue-violet ambient glows.
- **Glass Material:** Shared recipe (`.topbar-inner`, `.eyebrow`, `.glass-chip`, `.quick-facts`, `.metric`, `.experience-card`, `.feature`, `.toolkit-grid`, `.about-section`, `.about-note`, `.contact-section`, `.ui-badge`, `.copy-button`, `.socials`, `.back-to-top`, `.theme-toggle`, `.about-mark`) uses `--glass-bg`, `backdrop-filter: blur(...) saturate(...)`, hairline border, inner top highlight, and layered shadow. Keep this unified.
- **Themes:** Dark is default (`<html data-theme="dark">`). Light theme (`#f4efe7` canvas) is opt-in via `.theme-toggle`, persisted in `localStorage` under `portfolio-theme`, applied before paint by the inline script in `index.html`, and reflected in `<meta name="theme-color">` (`#08080a` / `#f4efe7`).
- **Fixed Palette Surfaces:** The dashboard preview (`.ui-window` and children) intentionally stays dark in both themes using `--win-*` variables.
- **Ember Surfaces:** Primary CTA (`.ui-button-default`) and `.nav-contact:hover` use the ember gradient/hover color with `--on-ember` (`#1f0c06`) text for contrast in both themes.
- **Typography:** `Manrope` (display), `DM Sans` (body), `DM Mono` (labels/tags), `Instrument Serif` italic (accent words via `h1 em`, `h2 em` with gradient text clip).
- **Layout:** Container `--container: 1160px`, gutter `--pad-x: clamp(18px, 5vw, 40px)` (16px on phones); fluid type/spacing via `clamp()`.
- **Breakpoints:** `1040px` (about collapses), `900px` (hero/metrics/feature/contact stack, dashboard window stops floating), `680px` (topbar nav hidden, tighter cards, lighter blur, 3-up KPI row kept single-line), `560px` (phone layout — compact topbar, stacked KPI list with sidebar hidden, tighter type/spacing, footer reflow), `380px` (ultra-narrow 320–380px tuning). Verified on Galaxy S24 viewport 360×780 @3x, plus 320/412/560/600/780×360 landscape/1440.
- **Mobile & Touch:** `overflow-x: clip` on `html`, `body`, and `.hero-art` keeps the rotated orbit rings from widening the mobile layout viewport (rings are sized off `.hero-art`, not `vw`). All interactive controls are ≥44px tall. Safe-area insets are respected via `viewport-fit=cover` plus `env(safe-area-inset-*)` on `body`, `.topbar`, and footer. Under `680px`, small pills skip `backdrop-filter` and larger glass panels drop to lighter `blur(14px)`; on `(hover: none)` hover lifts are neutralized and `:active` presses are used instead.
- **Motion:** Orbit rings, planet float, chip float, status pulse, bar rise, hover lifts, and scroll-driven reveals (`animation-timeline: view()` behind `@supports`). Animate only `transform`/`opacity`; honor `prefers-reduced-motion`. Scroll-driven reveals are limited to `min-width: 901px` so phones get instant paint.

## Guidelines for Changes
- **Accessibility:** Ensure all interactive elements have `aria-label` or descriptive text, proper `:focus-visible` states, skip link, decorative art marked `aria-hidden`, external links `rel="noopener noreferrer"`, and curly punctuation in copy.
- **CSS:** Maintain the design system tokens in `style.css`; do not define one-off colors that bypass `:root` / light-theme tokens. Never gut or replace `style.css` with a stub — it must stay a complete stylesheet covering every class used by `main.jsx`. Prefer `transform`/`opacity`; avoid `transition: all`.
- **Content:** Any textual or structural changes should prioritize updating `data.json` over hardcoding strings in `main.jsx`.
- **Icons/Art:** `public/favicon.svg` is an orbital planet mark; keep it consistent with the hero art in `main.jsx`.
