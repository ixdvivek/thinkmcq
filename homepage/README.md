# th!nkMCQ — Homepage redesign (front-end handoff)

Static, framework-free HTML/CSS/JS build of the Figma file **"ThinkMCQ – Phitany" → ThinkMCQ • Homepage Redesign Dec 2026 • Web**, made responsive for every common breakpoint. Content comes from the live site (thinkmcqtest.phitanydev.in).

## Two options

| Page | What's different |
|---|---|
| `index.html` (Option A) | Dark photo hero, 42dot Sans headings |
| `index-b.html` (Option B) | Figtree throughout, split "think" hero (doctor + animated thought bubble), centred header, gradient search band, individual council logos. Adds `css/option-b.css`, `js/option-b.js` and GSAP 3.12.5 from cdnjs |

Everything below the hero is shared, so both options use the same components and tokens.

### Option B interactions (js/option-b.js)
- Headline words rise in; panel, doctor and bubble enter in sequence.
- Two people (Figma "img 1" and "img 2") cross-fade every 6s. Each `[data-slide]` carries its bubble question (`data-question`) and the bubble's desktop x-offset (`data-bubble-x`); the bubble glides there and its text cross-fades.
- Hovering or focusing an exam chip makes the bubble ask about that exam (`data-think` on each chip).
- Idle float, sparkle twinkle and mouse parallax on wide screens; scroll reveals further down the page.
- All motion is off for `prefers-reduced-motion`; without JS the hero is fully static and readable.

## Files

```
index.html            Homepage (header + footer are marked as shared partials)
css/tokens.css        Design tokens — colours, type, spacing, radius, shadow, layout
css/base.css          Reset, type styles, container/section primitives, utilities
css/components.css    Buttons, header/nav, mega dropdown, drawer, search, tabs, cards, footer
css/sections.css      Homepage-only section layout
js/main.js            All behaviour (no dependencies), driven by data-* attributes
assets/img            Responsive photos (.webp + .jpg fallback, several widths)
assets/logos          Header logo (light + dark), footer logo, Souvenir, payment partners (SVG)
assets/icons          Lucide line icons (lucide-static 0.468, ISC). The page uses the inline sprite at the top of <body>; swap for the lucide package if the devs prefer
```

Load order: `tokens → base → components → sections`. Fonts: **42dot Sans** (headings) and **Figtree** (body), both from Google Fonts.

## Breakpoints

| Name | Min width | What changes |
|---|---|---|
| base | 0 | 1-col layouts, drawer nav, stacked search, horizontal scroll for exam/blog cards |
| sm | 576 | exam + blog cards become grids |
| md | 768 | search bar becomes one row, feature rows go 2-col |
| lg | 1024 | 4-col package grid, 4 icon tiles in a row |
| xl | 1200 / 1280 | full nav pill + mega dropdown, 5-col package grid |

Type and spacing scale fluidly between 375px and 1440px (`clamp()` in tokens.css).

## Dynamic regions (search for `DYNAMIC:` and `DEV:` comments)

| Region | Markup to loop | Notes |
|---|---|---|
| Mega dropdown + mobile drawer | `.mega__council`, `details.drawer__council` | councils × professions. Routes: `/license/{council}`, `/search/{council}/{profession}` |
| Council picker in search | `li.select__option[data-value]` | submits `council` + `q` as GET to `/search` (change `action`) |
| Search suggestions | `<script type="application/json" id="course-data">` | array of `{n: name, p: profession, u: url}`; main.js filters it as the user types (swap for an AJAX endpoint if the list grows) |
| Sticky search | `[data-sticky-search]` | the hero search bar sticks to the top and goes compact (`.is-stuck`); there is no sticky navbar — the header sits over the hero only |
| Profession tabs | `button[role=tab]` + `.tabs__panel` | count badge = number of packages |
| Package cards | `li.pkg-card` | first 10 visible; the rest get `data-extra hidden` (handled by "Show all") |
| Package image | `.pkg-card__media.ph` | placeholder → replace with `<img src="…" alt="" loading="lazy">` keeping the class |
| Testimonials | `figure.quote-card` | **sample content — replace with verified reviews and remove `.proto-note`** |
| Blog | latest 5 posts, `li > a.blog-card` | |
| Cart count | `.cart-link__count[data-count]` | hidden when 0 |
| Newsletter | `form[data-newsletter]` | set `action`, add CSRF, remove the demo `preventDefault` in main.js |

Keep from the live site: CSRF meta tag, GTM (GTM-KKBDKZP), Facebook domain verification, WhatsApp number.

## Accessibility built in

Skip link · landmarks · one `h1` · ARIA tabs (arrow keys, Home/End) · listbox council picker (keyboard) · dropdown opens on hover *and* click, closes on Esc/blur · focus-visible rings · `prefers-reduced-motion` respected · `#serviceslist` id kept so existing links still work · tab deep links (`/#dentist`, `/#nurses-allied-health`).

## Content notes

- Three test entries on the live site were left out of Nurses & Allied Health (`qqqqqqqqqq-test`, `demo-test2`, `a-demo-text1`), so that tab shows 29.
- Live site's "Alternative Medicine" links in the menu point to `/search/{council}/` (no slug). This build uses `/search/{council}/alternative-medicine` — confirm the route.
- The "Why AI Scenario Reconstruction" photo from Figma is a power-plant control room and only 600×800 px — replace with a medical/exam visual at ≥1400 px wide.
- Live-site sections not in the Figma design (not built): "Master Real-Exam Scenario Variations" and "Traditional MCQs vs AI Scenario Practice".
