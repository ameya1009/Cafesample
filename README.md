# AURUM — Specialty Coffee Experience

A static HTML/CSS/JavaScript showcase website for **AURUM**, a specialty coffee experience, built with **GSAP 3.12.5 + ScrollTrigger**, embedded **Sketchfab 3D** interior viewer, **YouTube** ambient video layers, and **Unsplash** photography — zero build step required.

---

## Implemented Features

| Feature | Implementation |
| :--- | :--- |
| Loading screen & progress bar | Vanilla JS timer + CSS transition (`#loader`, `#loader-fill`, `.hidden`) |
| Custom lag-trail cursor | `requestAnimationFrame` follower + hover state (`#cursor`, `.cursor-hover`) |
| Sticky glassmorphic navbar & smooth scroll | Scroll listener toggling `#navbar.scrolled` + anchor smooth scroll |
| Hero video backdrop & live roast HUD | YouTube embed (`#hero-video-wrap`), GSAP entrance timeline, cycling roast indicator (`#hud-roast`) |
| Interactive 3D cafe space | Sketchfab 3D model embed (`#sketchfab-frame`) + 3-column Unsplash interior strip |
| Three-act coffee film grid | 3 embedded YouTube video cards (`Act I`–`Act III`) with GSAP ScrollTrigger reveals |
| Origins & provenance counters | ScrollTrigger animated counters (`.stat-n`) + origin cards & layered farm photography |
| Menu & retail coffee bags | 4 menu cards + 3 coffee bag cards with Unsplash photography |
| Table reservation form & guest stepper | `#res-form` (`onsubmit="handleRes(event)"`), `#g-minus`/`#g-plus`/`#g-count` stepper (1–8 guests), and `#res-success` confirmation |

---

## Local Verification & Serving

Run the automated contract tests (requires Node.js):

```bash
npm test
```

To preview locally in a browser, open `index.html` directly or serve the directory with any static HTTP server:

```bash
npx serve .
```

---

## Repository Structure

```text
Cafesample/
├── .gitattributes      # Linguist language classification (HTML/CSS/JS, docs, vendored tests)
├── .gitignore
├── README.md
├── package.json        # Test script (node --test tests/site.test.mjs)
├── index.html          # Single-page markup (6 sections + footer)
├── css/
│   └── style.css       # Design tokens, glassmorphism, layout, and responsive rules
├── js/
│   ├── main.js         # Loader, custom cursor, navbar, GSAP ScrollTrigger, HUD, reservation & stepper
│   └── cursor.js       # Unreferenced legacy cursor script from initial commit (aa35917); not loaded by index.html
└── tests/
    └── site.test.mjs   # Automated DOM/CSS/JS/asset contract & behavior tests
```

---

## Design System

| Token | Value |
| :--- | :--- |
| Amber (`--amber`) | `hsl(32, 85%, 52%)` |
| Mahogany (`--mahogany`) | `hsl(15, 60%, 14%)` |
| Slate (`--slate`) | `hsl(220, 15%, 9%)` |
| Cream (`--cream`) | `hsl(42, 40%, 92%)` |
| Glass (`--glass-bg`) | `rgba(255, 255, 255, 0.04)` |

**Typography:** `Cormorant Garamond` (serif headlines) + `DM Sans` (body) via Google Fonts.

---

## License

MIT — free to use and adapt.
