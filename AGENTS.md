# Agent Instructions

This repository is a personal portfolio built with Vite, React, and custom CSS.

## Development Commands
- `npm run dev`: Start the Vite development server (usually at http://localhost:5173).
- `npm run build`: Build for production.

## Key Architecture
- **Tech Stack:** React (JSX), Vite, standard CSS.
- **Data Source:** `data.json` serves as the primary content source for the site.
- **UI Primitives:** Located in `src/components/ui/`.
- **CSS:** Uses custom CSS variables defined in `:root` inside `style.css`.
- **Styling Conventions:** 
  - Fluid typography and spacing using `clamp()`.
  - Responsive design with breakpoints at `900px` and `560px`.
  - Accessible interactive elements (focus states, `aria-label`, skip links).

## Guidelines for Changes
- **Accessibility:** Ensure all interactive elements have `aria-label` or descriptive text, proper `focus-visible` states, and logical focus management.
- **CSS:** Maintain the design system (tokens in `style.css`). Prefer `transform`/`opacity` for animations. Avoid `transition: all`.
- **Content:** Any textual or structural changes should prioritize updating `data.json` over hardcoding strings in `main.jsx`.
- **Consistency:** Maintain the "Orbital Systems" visual identity (palette: `#f5f1e9`, `#d45d3f`, `#22221f`).
