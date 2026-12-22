# Agent Instructions

This repository is a personal portfolio for Sunny Kumar, built with Vite, React, and custom CSS.

## Development Commands
- `npm run dev`: Start the Vite development server (served under `/portfolio-2612/`, usually at http://localhost:5173/portfolio-2612/).
- `npm run build`: Build for production.
- `npm run preview`: Preview the production build locally.

## Deployment
- Free hosting via GitHub Actions → GitHub Pages (`.github/workflows/deploy.yml`) on every push to `main`.
- Live URL: https://codewithsunny17.github.io/portfolio-2612/
- `vite.config.js` sets `base: '/portfolio-2612/'`, so root-absolute asset links (e.g. `/favicon.svg`) are rewritten at build time.

## Key Architecture
- **Tech Stack:** React (JSX), Vite, standard CSS.
- **Data Source:** `data.json` serves as the primary content source for the site.
- **UI Primitives:** Located in `src/components/ui/` (`button.jsx`, `badge.jsx`, `card.jsx`).
- **Entry Points:** `index.html` (theme bootstrap, fonts, favicon), `src/main.jsx` (app, orbital art, theme toggle, copy-email button).
- **CSS:** Single stylesheet `style.css`; all design tokens live in `:root` and are overridden for light mode under `html[data-theme='light']`.

## Design System — "Orbital Glass"
- **Aesthetic:** Dark-first Liquid Glass. Deep ink background (`#08080a`) with ember/coral accent (`#ff8a68`, strong `#ffa78c`, hover `#e2603e`) and cool blue-violet ambient glows.
- **Glass Material:** Shared recipe (`.topbar-inner`, `.eyebrow`, `.glass-chip`, `.quick-facts`, `.metric`, `.experience-card`, `.feature`, `.toolkit-grid`, `.about-section`, `.about-note`, `.contact-section`, `.ui-badge`, `.copy-button`, `.socials`, `.back-to-top`, `.theme-toggle`, `.about-mark`) uses `--glass-bg`, `backdrop-filter: blur(...) saturate(...)`, hairline border, inner top highlight, and layered shadow. Keep this unified.
- **Themes:** Dark is default (`<html data-theme="dark">`). Light theme (`#f4efe7` canvas) is opt-in via `.theme-toggle`, persisted in `localStorage` under `portfolio-theme`, applied before paint by the inline script in `index.html`, and reflected in `<meta name="theme-color">` (`#08080a` / `#f4efe7`).
- **Fixed Palette Surfaces:** The dashboard preview (`.ui-window` and children) intentionally stays dark in both themes using `--win-*` variables.
- **Ember Surfaces:** Primary CTA (`.ui-button-default`) and `.nav-contact:hover` use the ember gradient/hover color with `--on-ember` (`#1f0c06`) text for contrast in both themes.
- **Typography:** `Manrope` (display), `DM Sans` (body), `DM Mono` (labels/tags), `Instrument Serif` italic (accent words via `h1 em`, `h2 em` with gradient text clip).
- **Layout:** Container `--container: 1160px`, gutter `--pad-x: clamp(18px, 5vw, 40px)`; fluid type/spacing via `clamp()`.
- **Breakpoints:** `1040px` (about collapses), `900px` (hero/metrics/feature/contact stack), `680px` (topbar nav hidden, tighter cards/dashboard), `420px` (compact topbar, smaller type).
- **Motion:** Orbit rings, planet float, chip float, status pulse, bar rise, hover lifts, and scroll-driven reveals (`animation-timeline: view()` behind `@supports`). Animate only `transform`/`opacity`; honor `prefers-reduced-motion`.

## Guidelines for Changes
- **Accessibility:** Ensure all interactive elements have `aria-label` or descriptive text, proper `:focus-visible` states, skip link, decorative art marked `aria-hidden`, external links `rel="noopener noreferrer"`, and curly punctuation in copy.
- **CSS:** Maintain the design system tokens in `style.css`; do not define one-off colors that bypass `:root` / light-theme tokens. Never gut or replace `style.css` with a stub — it must stay a complete stylesheet covering every class used by `main.jsx`. Prefer `transform`/`opacity`; avoid `transition: all`.
- **Content:** Any textual or structural changes should prioritize updating `data.json` over hardcoding strings in `main.jsx`.
- **Icons/Art:** `public/favicon.svg` is an orbital planet mark; keep it consistent with the hero art in `main.jsx`.
