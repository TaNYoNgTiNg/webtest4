# Design System Reference: *The Boat* (SBS Interactive Graphic Novel)

## 1. Source & Capture Context

| Field | Value |
| :--- | :--- |
| **Reference URL** | `https://www.sbs.com.au/theboat/` |
| **Page Title** | `The Boat \| SBS` |
| **Capture Date** | `2026-12-05` (UTC `2026-12-04T16:59Z`) |
| **Capture Method** | Live browser inspection (`1015×1033` / `1015×1034` desktop viewport), verbatim extraction of `styles/main.css` (`41,030` chars) and `styles/vendor.css` (`99,411` chars), DOM bounding-box measurements, network font/asset logs, and direct visual inspection of rendered screenshots. |
| **Firecrawl Note** | `firecrawl` CLI and `FIRECRAWL_API_KEY` were not configured in this environment; live browser capture was used instead. To re-run via Firecrawl CLI once configured: `firecrawl scrape "https://www.sbs.com.au/theboat/" --format branding,markdown,images --full-page-screenshot --json -o .firecrawl/design-reference.json` |
| **Local Reference Screenshot** | [`.firecrawl/design-reference.png`](.firecrawl/design-reference.png) (host-verified Chapter 6 reading view; Landing, Chapter 2, and Chapter 3 views were also inspected visually during capture). |

> **Provenance Legend:** Throughout this document, values are explicitly tagged as **`[Extracted CSS]`** (verbatim from `styles/main.css`, `styles/vendor.css`, or inline `<style>`), **`[Measured DOM]`** (live `boundingBox()` at `1015×1034`), **`[Visual Estimate]`** (sampled/observed from rendered pixels), or **`[Proposed]`** (recommended implementation adaptation).
>
> **Rights Notice:** All illustrations, hand lettering (*Hand of Huynh*), logos (SBS), audio, and narrative copy on `sbs.com.au/theboat` are third-party copyrighted works by SBS, Nam Le, and Matt Huynh. This document records structural design patterns only and does not grant rights to reuse third-party assets or trademarks.

---

## 2. Visual Direction & Editorial Identity

*The Boat* is a full-bleed, scroll-choreographed interactive graphic novel built around a **monochrome sumi-e ink-wash** aesthetic:

- **Dual-Polarity Narrative Canvas:** The experience alternates between **Storm Dark (`#000000`)** for tempestuous, claustrophobic, or memory-heavy chapters (Preloader, Title, Chapter 1 storm, Chapter 4) and **Gallery Paper (`#FFFFFF`)** for daylight, human intimacy, and stark ink-on-paper comic spreads (Chapter 1 second half, Chapters 2, 3, 5, and 6).
- **Hand-Crafted Imperfection Over UI Polish:** Borders, speech bubbles, checkboxes, chapter rail strips, and headings are organic brush/ink artifacts rather than geometric primitives. There are no synthetic drop shadows, glassmorphism blurs, or rounded SaaS cards.
- **Literary Serif + Raw Brush Lettering Contrast:** Editorial prose is set in classic book serif (`Plantin Infant W01`) with generous negative space, contrasting sharply against energetic, hand-brushed comic lettering (`Hand of Huynh`) for titles, speech bubbles, and diegetic UI toggles.
- **Restrained Chromatic Accents:** Color is almost entirely absent except for two intentional emotional/functional signals:
  1. **Warm Amber-Gold (`~#E8A331`)** highlighting the active chapter square on the right-edge ink rail.
  2. **Muted Coral-Vermilion Watercolor (`~#E8B4AE`)** hibiscus washes bleeding behind black sumi-ink panels in Chapter 2.

---

## 3. Design Tokens

### 3.1 Color Palette

| Semantic Role | Value | Provenance | Observed Usage |
| :--- | :--- | :--- | :--- |
| **Canvas — Storm Dark** | `#000000` | `[Extracted CSS]` | `body` background, Preloader, Landing screen, Chapter 1 (storm), Chapter 4 |
| **Canvas — Paper Light** | `#FFFFFF` | `[Extracted CSS]` | Story stage background for Chapter 1 (2nd half), Chapters 2, 3, 5, 6 |
| **Ink — Primary Dark** | `#000000` | `[Extracted CSS]` | `.dark`, `.frame-internal-text`, `.bk-*` speech bubble text, sumi-ink artwork |
| **Ink — Primary Light** | `#FFFFFF` | `[Extracted CSS]` | `.light`, `.end .about`, `.end .credits`, dark-chapter narrative prose & title art |
| **Chrome — Control Label** | `#CCCCCC` | `[Extracted CSS]` | `#footer-container .settings input[type=checkbox]+label` (`SOUND`, `AUTO SCROLL`, `FULL SCREEN`) |
| **Chrome — Active Chapter Accent** | `#E8A331` / `#F0A500` | `[Visual Estimate]` | Hand-painted active square border (`selected@2x.png`) on the right chapter nav rail |
| **Accent — Floral Watercolor Wash** | `#E8B4AE` / `#F2CFCB` | `[Visual Estimate]` | Translucent hibiscus watercolor background layers in Chapter 2 |
| **Surface — Compliance Footer** | `#1B2024` | `[Extracted CSS]` | `#sbs-footer` fixed legal/acknowledgement bar |
| **Text — Compliance Muted** | `#9BA4AC` | `[Extracted CSS]` | `#sbs-footer` Acknowledgement of Country copy |
| **Text — Compliance Link** | `#F1F2F3` | `[Extracted CSS]` | `#sbs-footer a` (`Terms & Conditions`, `Privacy`, `Complaints`) |
| **Neutral — Error / Gutter** | `#444444` / `#AAAAAA` | `[Extracted CSS]` | `.error` container (`#444`), `.error .continue a` (`#aaa`), dark panel gutters (`#333–#444` visual) |

### 3.2 Typography

#### Font Families
1. **Narrative Serif (Primary Reading Voice):** `'Plantin Infant W01'`, `'Plantin Infant W01 It'`, `PlantinInfantW01-Bold`, `PlantinInfantW01-BoldIt`, fallback `Arial, sans-serif` — self-hosted under `styles/fonts-vendor/*.woff2` (`[Extracted CSS]`, confirmed HTTP 200).
2. **Credits & Subheadings Serif:** `'Plantin W01 Light'`, `'Plantin W01 Semibold'`, `PlantinW01-SemiboldItal`, `'Plantin W01'`, `'Plantin W01 Bold'` — self-hosted under `styles/fonts-vendor/` (`[Extracted CSS]`).
3. **Display / Speech / Diegetic UI Brush:** `'Hand of Huynh Regular Italic'` and `'Hand of Huynh Bold Italic'` — custom hand-lettered font by Matt Huynh, self-hosted under `styles/fonts/hand-of-huynh-*.{eot,woff}` (`[Extracted CSS]`, confirmed HTTP 200).
4. **Legacy Body Base:** `StoneInformalITCW01-Md, Arial, sans-serif` — referenced via insecure `http://fast.fonts.net/...` `@import`, which is blocked by modern HTTPS mixed-content policies and falls back to `Arial, sans-serif` (`[Extracted CSS]`).
5. **Compliance Bar Sans:** `'Roboto', sans-serif` — loaded from Google Fonts inside inline `<style>` for `#sbs-footer` (`[Extracted CSS]`).

#### Type Scale & Rules (`[Extracted CSS]`)

| Token / Selector | Font Family | Size | Line Height | Transform / Weight | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `body` | `StoneInformalITCW01-Md, Arial, sans-serif` | `12px` | `1.42857143` (`vendor.css`) | `400` | Base fallback |
| `.x-small`, `.end .credits` | `Plantin Infant W01` | `18px` | `26px` (`1.44`) | `400` | Secondary prose, end credits body |
| `.small`, `.end .about`, `.end .credits h4` | `Plantin Infant W01` / `PlantinW01-SemiboldItal` | `23px` | `32px` (`1.39`) | `400` | Standard narrative caption / beat |
| `.attribution-text .author/.illustrator` | `Plantin Infant W01 It` | `26px` | Inherited | Italic | Attribution callouts |
| `.medium`, `.end .credits h3` | `Plantin Infant W01` / `Plantin W01 Semibold` | `32px` | `45px` (`1.41`) | `400` | Emphasized story beats, credits section heads |
| `.large`, `.end .credits h2` | `Plantin Infant W01` / `PlantinInfantW01-BoldIt` | `42px` | `48px` (`1.14`) | `400` (italic bold face) | Major dramatic beats, credits title |
| `.bk-font-small` | `Hand of Huynh Regular Italic` | `18px` | `24px` (`1.33`) | Normal / Uppercase on `.emphasis` | Small speech bubbles |
| `.bk-font-regular` (`.bk-x-small*`..`.bk-large*`) | `Hand of Huynh Regular Italic` | `24px` | `28px` (`1.17`) | Normal / Uppercase on `.emphasis` | Standard comic dialogue bubbles |
| `.bk-font-large` (`.bk-x-large*`) | `Hand of Huynh Regular Italic` | `42px` | `48px` (`1.14`) | Normal / Uppercase on `.emphasis` | Shouts / dramatic speech bubbles |
| `.bk-*.emphasis` | `Hand of Huynh Bold Italic` | Tier size | Tier LH | `uppercase` | Exclamations (`MAI!`, `MAI, HA?`) |
| `#footer-container .settings label` | `Hand of Huynh Bold Italic` | `10px` | `20px` (height) | `uppercase` | Bottom-left toggles (`SOUND`, `AUTO SCROLL`, `FULL SCREEN`) |
| `#sbs-footer` | `Roboto, sans-serif` | `12px` | `24px` (`2.0`) | `400` | Fixed legal/acknowledgement bar |

### 3.3 Spacing, Layout & Layering Tokens

| Token / Element | Value | Provenance | Notes |
| :--- | :--- | :--- | :--- |
| **Viewport Frame Border** | `30px` (`border-image-slice: 70 75 70 75 stretch`) | `[Extracted CSS]` | `html.desktop #app-container:after` deckle ink frame |
| **Narrative Beat Bottom Margin** | `160px` (`margin: 0 0 160px`) | `[Extracted CSS]` | `.display-text` vertical breathing room between beats |
| **Internal Frame Text Padding** | `0 40px` | `[Extracted CSS]` | `.frame-internal-text` centered table-cell horizontal inset |
| **Panel Gutter (3-Column Grid)** | `~24px–32px` | `[Visual Estimate]` | Consistent white negative-space alleys between square panels |
| **Chapter Nav Rail** | `36px × 500px`, `right: 0; top: 50%; margin-top: -250px` | `[Extracted CSS]` / `[Measured DOM]` | Measured `x=979.2, y=266.8` at `1015×1034` |
| **Bottom Controls Bar** | `height: 70px; bottom: 50px` (above compliance bar) | `[Extracted CSS]` / `[Measured DOM]` | Measured `y=913.6, 1015.2×70`; `z-index: 2000` |
| **Control Toggle Spacing** | `margin: 0 30px 0 10px; padding-left: 30px` | `[Extracted CSS]` | Checkbox SVG `28×25px` + label spacing |
| **SBS Watermark Logo** | `76px × 61px`, `opacity: 0.35` | `[Extracted CSS]` / `[Measured DOM]` | Bottom-right above compliance bar (`x=917.2, y=913.6`) |
| **Top-Right Social Bar** | `top: 20px; right: 20px` | `[Extracted CSS]` / `[Measured DOM]` | Measured `223.3×25.3` |
| **SBS Compliance Footer** | `height: 50px`, `padding: 13px 24px; gap: 16px` | `[Extracted CSS]` / `[Measured DOM]` | Fixed bottom flex bar (`y=983.6, 1015.2×50`) |
| **Z-Index Hierarchy** | Controls `2000` < Chapter Nav `10000` | `[Extracted CSS]` | Story stage & deckle border sit beneath fixed chrome |

### 3.4 Borders, Radii & Elevation

- **Border Radius:** `0px` across comic panels, containers, and bars; circular hand-drawn SVG outlines only for the 3 bottom-left checkboxes (`[Extracted CSS]` / `[Visual Estimate]`).
- **Panel Borders:** Irregular, hand-brushed black ink outlines (`~1.5px–3px` visual weight) baked into artwork PNGs, occasionally tilted `0°–5°` organically (`[Visual Estimate]`).
- **Elevation / Shadows:** None (`box-shadow: none`). Depth is achieved strictly through ink-wash tonal values, overlapping inset panels, and multi-plane scroll parallax.

---

## 4. Layout & Section Architecture

### 4.1 Scroll-Driven Stage Architecture (`[Extracted CSS]`)
Rather than a conventional vertically flowing HTML document, *The Boat* mounts a fixed `100% × 100%` WebGL/HTML5 stage driven by a hidden virtual scroll container:
- `#scroll-manager-outer-container`: `position: absolute; overflow: hidden !important;`
- `#scroll-manager-container`: `width: 120%; overflow-y: scroll; margin-right: -14px; background-color: rgba(255,255,255,.01); will-change: scroll-position;` (pushes native scrollbar off-screen while capturing wheel/touch scroll).
- `#scroll-manager-fake-content`: `visibility: hidden;` (sets total virtual scroll height to scrub timeline keyframes, parallax layers, and audio cues).
- **Widescreen Stage Scaling Note (`[Visual Estimate]`):** At `1015×1034`, wide compositions (landing title `THE BOAT` and outer columns of 3-column story spreads) crop slightly at the left/right edges, indicating the stage is composed for a wider `16:9` desktop canvas (`≥ 1280px–1440px`).

### 4.2 Section & Chapter Progression
1. **Preloader (`#preloader-container`)**: Full-screen `#000` storm rain canvas, centered `LOADING` → `CLICK TO START` brush prompt (`background-position: center 48%`), bottom headphone recommendation badge (`bottom: 10%`, desktop only).
2. **Landing / Title Screen (`images/001-landing/`)**: Dark stormy ink-wash sky & ocean, animated angled rain streaks, 5 white festival laurel wreaths across the top, monumental brushed `THE BOAT` title, 3-line brushed credits (`NAM LE` / `MATT HUYNH` / `SBS`), swaying foreground boat silhouette, and bottom-center `SCROLL ↓` cue.
3. **Chapter 1 — *THE STORM***: Opens on `#000` storm waves with white `Plantin Infant W01` prose, then transitions mid-chapter to `#FFFFFF` paper with black serif prose and tilted sumi-ink panels.
4. **Chapter 2**: `#FFFFFF` paper enhanced with translucent coral-pink watercolor hibiscus washes, 3-column reading spreads over 3 square panels, centered single-line narrative beats, and full-bleed wash transitions.
5. **Chapter 3**: `#FFFFFF` paper featuring full-bleed panoramic market illustrations, overlapping inset close-up panels, and `Hand of Huynh` speech bubbles (`MAI!`, `MAI, HA?`).
6. **Chapter 4 — *AFTER THE STORM***: Returns to `#000` dark canvas with white brushed chapter heading.
7. **Chapter 5 — *SLOW FIRE***: `#FFFFFF` paper with black brushed chapter heading.
8. **Chapter 6 — *LAND***: `#FFFFFF` paper with asymmetrical pairings (framed ink portrait beside borderless floating ink-wash vignette) and sparse, high-whitespace prose beats (see [`.firecrawl/design-reference.png`](.firecrawl/design-reference.png)).
9. **End Credits (`.end`)**: `#000` surface with white `Plantin W01` / `Plantin Infant W01` centered typographic hierarchy (`h2` `42px` → `h3` `32px` → `h4` `23px` → body `18px`).

### 4.3 Story Reading Grid Patterns (`[Visual Estimate]` + `[Extracted CSS]`)
- **Single-Column Centered Beat:** Centered serif line or 2-line caption surrounded by generous vertical whitespace (`margin-bottom: 160px`) to pace emotional pauses.
- **3-Column Reading Spread:** Three equal-width left-aligned serif columns positioned directly above or below a matching row of 3 square ink-bordered panels.
- **Panoramic + Inset Panel:** Edge-to-edge monochrome wash scene with a darker-bordered rectangular close-up panel overlapping one side, bridged by overlapping speech bubbles.
- **Asymmetrical Vignette Pairing:** One hard-framed ink panel paired with a borderless, fading ink-wash figure floating on pure white paper.

---

## 5. Component Patterns

### 5.1 Ink Deckle Viewport Frame (`[Extracted CSS]`)
- Applied via `html.desktop #app-container:after` as a `pointer-events: none; position: fixed; inset: 0;` overlay using `border-width: 30px; border-image: url(../images/ui/border.png) 70 75 70 75 stretch;`.
- Frames the entire interactive stage like a torn Japanese print or sketchbook page without blocking pointer interaction.

### 5.2 Right-Edge Torn-Ink Chapter Rail (`#chapter-nav`) (`[Extracted CSS]` + `[Visual Estimate]`)
- Fixed right-center (`36×500px`), backed by a vertical torn black ink strip (`bg@2x.png`).
- Houses 6 chapter items (`38×56px`, `margin: 10px 0`), each displaying a hand-drawn numeral (`1@2x.png`–`6@2x.png`, `20×20px`).
- **Interactive States (`[Extracted CSS]`):**
  - Resting: `opacity: 0.33; transform: scale(0.7);`
  - Hover: `opacity: 1; transform: scale(0.85);`
  - Active/Selected: `opacity: 1; transform: scale(1.1);` framed by a warm amber-gold hand-painted square (`selected@2x.png`, `32×32px`) with per-chapter organic rotation (`175deg`, `66deg`, `176deg`, `224deg`, `331deg`, `154deg`).
- Hidden automatically at `@media (max-height: 515px)` and `@media (max-width: 768px)`.

### 5.3 Bottom-Left Media & Reading Controls (`#footer-container .settings`) (`[Extracted CSS]`)
- Three horizontal toggles (`SOUND`, `AUTO SCROLL`, `FULL SCREEN`), hidden at `<= 768px`.
- Custom SVG checkboxes (`checkbox-unchecked.svg` / `checkbox-checked.svg`, `28×25px`) — white hand-drawn circle, filled with a crisp black checkmark when checked.
- Paired with `10px` uppercase `Hand of Huynh Bold Italic` labels in `#CCCCCC`.

### 5.4 Speech Bubble Kit (`.bk-*`) (`[Extracted CSS]`)
- Composed as `display: table; position: absolute; background-repeat: no-repeat;` with an inner `.dialog` (`display: table-cell; vertical-align: middle; text-align: center; hyphens: manual;`).
- 5 scale tiers (`x-small`, `small`, `medium`, `large`, `x-large`) × directional tail variants (`nt`, `t`, `tr`, `r`, `br`, `b`, `bl`, `l`, `tl`, `squiggle-t-01`, `exclamation-r-01`), each with bespoke padding tuned to the hand-drawn PNG silhouette.

### 5.5 Responsive Rules (`[Extracted CSS]`)
- `@media (max-width: 768px)`: Hides `#chapter-nav-container`, `#footer-container .settings`, and `#social-container` to preserve canvas space.
- `@media (max-height: 515px)`: Hides `#chapter-nav-container` to prevent vertical clipping.
- `html.mobile` / `html.tablet`: Hides the desktop headphone preloader prompt and omits the `30px` desktop deckle border.

---

## 6. Imagery, Motion & Audio Inventory

| Category | Observed Asset Paths (`https://www.sbs.com.au/theboat/...`) | Role |
| :--- | :--- | :--- |
| **UI Chrome** | `images/ui/border.png`, `images/ui/checkbox-{checked,unchecked}.svg`, `images/logo-sbs.svg`, `images/ui/chapter-nav/{bg@2x,selected@2x,1@2x..6@2x}.png` | Viewport deckle frame, toggle controls, watermark, chapter rail |
| **Preloader** | `images/ui/site-preloader/{text-loading@2x,text-click@2x,icon-headphones@2x,text-headphones@2x}.png` | Entry gate & audio prompt |
| **Landing Parallax** | `images/001-landing/{title,text-nam,text-matt,text-sbs,text-20-mins,text-scroll,arrow,bg,boat-01,boat-02,hook-01,waves-pot,white-gradient,foreground-clouds-pot,cloud-pot-01,fog-pot}.png`, `lightning/lightning-bolt-01..04.png` | Multi-plane storm scene, animated rain/lightning, swaying boat & crane hook |
| **Festival Laurels** | `images/001-landing/laurels-{adobe,fwa,sheffield,mwf,ubud}.png` | Top-row white award badges |
| **Watercolor Accents** | `images/013-021/song-pt1-bg-flowers-white-left.png` (and sibling floral washes) | Chapter 2 coral-pink watercolor blooms |
| **Bubble Kit** | `images/bubble-kit/*.png` | Directional hand-drawn speech bubbles |
| **Audio** | `audio/music/*.ogg`, `audio/sfx/*.ogg` | Scroll-synced chapter scores & ambient SFX (thunder, waves, market, seabirds) |

---

## 7. Implementation Guidance (Static HTML / CSS / JS)

The current workspace (`index.html`, `styles.css`, `app.js`, `data.js`) is a vanilla HTML/CSS/JS stack. Below are **`[Proposed]`** tokens and adaptations to translate *The Boat*'s visual system cleanly without proprietary fonts or legacy scroll-hijacking hacks:

### 7.1 Starter CSS Custom Properties (`[Proposed]`)
```css
:root {
  /* Core Surfaces & Ink */
  --surface-storm: #000000;
  --surface-paper: #ffffff;
  --ink-dark: #000000;
  --ink-light: #ffffff;

  /* Chrome & Accents */
  --chrome-muted: #cccccc;
  --accent-chapter: #e8a331;
  --accent-floral-wash: rgba(232, 180, 174, 0.55);
  --footer-bg: #1b2024;
  --footer-text: #9ba4ac;
  --footer-link: #f1f2f3;

  /* Active Theme Defaults (toggle via [data-theme="storm" | "paper"]) */
  --bg: var(--surface-paper);
  --fg: var(--ink-dark);

  /* Typography (Open-Source Substitutes for Plantin Infant & Hand of Huynh) */
  --font-narrative: "EB Garamond", "Crimson Pro", Georgia, serif;
  --font-brush: "Permanent Marker", "Caveat Brush", cursive;
  --font-ui: "Roboto", system-ui, -apple-system, sans-serif;

  /* Narrative Scale */
  --text-xs: 1.125rem;   /* 18px / 26px */
  --text-sm: 1.4375rem;  /* 23px / 32px */
  --text-md: 2rem;       /* 32px / 45px */
  --text-lg: 2.625rem;   /* 42px / 48px */

  /* Layout & Spacing */
  --beat-gap: clamp(5rem, 12vh, 10rem);
  --panel-gutter: clamp(1rem, 2.5vw, 2rem);
  --chapter-rail-w: 36px;
}

[data-theme="storm"] {
  --bg: var(--surface-storm);
  --fg: var(--ink-light);
}

[data-theme="paper"] {
  --bg: var(--surface-paper);
  --fg: var(--ink-dark);
}
```

### 7.2 Architectural Recommendations (`[Proposed]`)
- **Modern Scroll Choreography:** Replace the legacy `width: 120%; margin-right: -14px` scrollbar-hiding trick with native document scrolling + `IntersectionObserver` (for chapter theme swaps, active rail highlighting, and audio crossfades) and `requestAnimationFrame` / CSS `scroll-timeline` for subtle parallax transforms.
- **Accessible Motion & Audio:** Honor `@media (prefers-reduced-motion: reduce)` by disabling rain/boat sway/parallax drift, and keep audio opt-in via a clear toggle (matching the site's preloader click gate + `SOUND` toggle).
- **Widescreen & Narrow Viewport Framing:** Use a responsive centered reading container (`max-width: 1200px; padding-inline: clamp(1.25rem, 4vw, 3.5rem)`) so 3-column comic spreads never clip at `1015px`, collapsing cleanly to 1 column below `768px`.
- **Organic Borders Without Heavy PNGs:** Use subtle SVG `feTurbulence` / `feDisplacementMap` filters or crisp SVG ink-border overlays to replicate the hand-painted panel edges and torn chapter rail cleanly at any DPI.

---

## 8. Unresolved Details & Capture Gaps

- **Firecrawl JSON Not Captured:** Because `firecrawl` CLI and `FIRECRAWL_API_KEY` are not configured in this environment, `.firecrawl/design-reference.json` was not generated; all CSS rules were extracted directly from the live site's stylesheets instead.
- **Blocked Legacy Font Import:** `styles/main.css` imports `http://fast.fonts.net/...` (`StoneInformalITCW01-Md`), which is blocked on HTTPS by mixed-content policy; the rendered site relies on self-hosted `Plantin Infant W01`, `Plantin W01`, and `Hand of Huynh`.
- **Cross-Origin Social Widgets:** Twitter and Facebook iframes inside `#social-container` could not be inspected internally and rendered as dark placeholder boxes in the sandboxed browser.
- **Mobile & Interactive States:** Only desktop viewports (`1015×1033` / `1015×1034`) were visually captured. Mobile layout (`<= 768px`), exact JS parallax easing curves, and WebGL shader parameters were not decompiled from the minified application bundle.
