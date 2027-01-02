# Portfolio Project — Claude Context

## What this is
A single-file interactive portfolio SPA for **M. Roshdy Kamel** (Principal Enterprise Solutions Architect, Pinnacle Misr).
Built as static files — no framework, no build step, no npm.

## File structure
```
/your-project-folder
  index.html       ← content, base styles and page logic
  theme.css            ← visual theme, loaded after the base styles (colors, type, cards, hero)
  background.js        ← animated circuit background + pointer light on cards
  profile-header.js    ← collapses the hero identity into a fixed profile card on scroll
  profile.jpg          ← place your photo here (referenced as ./profile.jpg)
  CLAUDE.md            ← this file
```

The CV is generated as a country-specific PDF from the portfolio content.

## What's already built
- Circuit-trace canvas background with moving packets; lights up near the pointer, static under reduced motion
- Dark / light theme toggle
- Fixed top nav with scroll-active highlight + hamburger mobile menu
- Side nav dots (right edge, hover shows label)
- Sections: Hero → About → Experience (timeline) → Projects → Skills → Education → Contact
- Fade-in on scroll, staggered timeline animations, animated skill bars
- **Profile photo** in hero right column — gradient ring, pulsing glow, fallback to "MRK" initials
- **Download CV** button in nav → country-specific PDF generated from current portfolio content
- **Company logos** — stored in `img/`, with a Lucide icon as fallback
- Full deploy tweaks: OG tags, Twitter Card, JSON-LD Person schema, canonical, favicon, robots, theme-color, lazy loading

## Key constants to know
| Thing | Value |
|---|---|
| Accent color | purple, for structure and emphasis (`#8f87ff` text, `#6c63ff` fills) |
| Accent 2 | `#00d4aa` (teal), for live and clickable things |
| Font | Archivo (body, widened for headings), JetBrains Mono (labels, code card) |
| Email | roshdy89@gmail.com |
| Phone | +966 562 406 698 |
| LinkedIn | linkedin.com/in/roshdy-kamel |
| CV generation | Client-side PDF generated from portfolio content |
| Canonical URL | `https://roshdy.github.io/portfolio/` |

## CSS variables
The live values for dark and light are at the top of `theme.css`. They override the base values in `index.html`.

## Company logos approach
- Logos are files in `img/`, referenced as `./img/{name}`, with an `onerror` fallback to a Lucide icon. Do not use an outside logo service (Clearbit's closed on 8 December 2025)
- Transparent or wide logos: add the `logo-light` class to `.project-logo` for a white tile that shows the whole logo
- PMI shows an icon on purpose: PMI only allows its logo under its own agreement

## What still needs doing (known TODOs)
- [ ] Test generated CV output for both Egypt and Saudi Arabia

## How to preview locally
Install the **Live Server** VS Code extension → right-click `portfolio.html` → Open with Live Server.
