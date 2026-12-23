# Rightway v7: how the site is put together

Static HTML, CSS and ES modules. `src/pages/<page>.html` + `src/layout.html` → `<page>.html` with `node lab/build.mjs [page]`.
**Never edit a built `*.html` in the root.** Served at http://localhost:5100 (`node .claude/skills/scroll-craft/scripts/serve.mjs --root v7 --port 5100` from D:\RW).

## The idea
The school's own film supplies the movement, and each section takes its colour from its own picture. There are no 3D scenes: they never matched the footage. The mark's four strokes still stand for the four pillars; that is our visual device, so never write it on the site as fact.

## Files you own
A page owns `src/pages/<page>.html` (first line `<!--{"title":"…","desc":"…","tone":"paper"}-->`), `assets/css/<page>.css` and `assets/js/<page>.js` (both linked automatically when they exist).
Shared files (layout, base.css, site.js, motion.js, clips.js, mark.js, build.mjs, school.json) are not yours. If one needs a change, put it in your report.

## Macros (build time)
- `<x-photo id="v02-girl-microscope" sizes="(min-width:900px) 50vw, 100vw" class="" eager caption="none|custom text" alt="" pos="50% 40%">`: responsive picture, alt text and a dated caption. An unknown or review-only id fails the build. Metadata: `lab/photos.json`.
  Use `caption="none"` only when the date is shown right beside the picture some other way.
- `<x-clip id="karate-court" tall eager class="" caption="" caption-ta="">`: a looping film with its first frame as the picture, dated caption and pause button. `tall` uses the portrait cut everywhere. Metadata: `lab/clips.json`.
- `<x-notices> <x-calendar> <x-transport> <x-quotes>`: from `school.json`; print nothing while empty.
- `<x-fact k="admissions.fees" label="fees for each class" ta="…">`: value from `school.json`, or a visible "To be confirmed" tag. `{{school.phone}}` prints a raw value.
- `<x-stroke k="tick|w|a|y">`, `<x-icon n="arrow|down|prev|close|menu|apply|phone|chat|mail|pin">`.

## Script kits
- `site.js`: `reduced`, `saveData`, `lang`, `t(en, ta)`, `setTone(section, tone)`.
- `motion.js`: `gsap, ScrollTrigger, SplitText, MQ, film(canvas, walkId)` (DrawSVG and MotionPath registered). MorphSVG: `assets/vendor/morph.min.js`, import only where used.
- `clips.js`: `start(figure, asked)`, `stop(figure)`; loaded on every page. `mark.js`: `STROKES`.
- Layouts in base.css: `.opener` (full-screen film with words beside it) and `.reel` (a stack of `.reel__panel`; `.is-right` puts the words on the right).
- A section without `data-own` or `style` gets `--bg` from its first picture at build time.

## Rules
- **Tones**: `data-tone="paper|white|grey|blue|night|ink|red"` on sections; the header follows. Use tokens, not new hex values. Red is for energy: one red world at most per page, and only large text or ink on it.
- **Type**: Space Grotesk headings, Inter body, IBM Plex Mono for years, times and class names only. Three families, sizes from tokens. No eyebrow labels, section numbers, badges or decorative words. Sentence case.
- **Copy**: short, plain, true. British/Indian English, "Grade", "LKG". No invented facts, numbers, quotes or superlatives; no em dashes; no "not X, but Y" (except the brief's own given lines).
- **Tamil**: every visible text element gets `data-ta="…"` (it replaces innerHTML, so put it on the innermost element). Script-made text uses `t()`. Drafts; reuse v4-stage's Tamil where it fits.
- **Pictures**: only from `lab/photos.json`. Prefer backs, hands, wide views; no child's face as a large background or decoration; no names. Prayer and ablution pictures only on Islamic Education. Annual Day hall is a hired venue, so never call it a school facility. Never "fully equipped".
- **Motion**: driven by scroll or by the user. Pin with CSS `position: sticky` + a scrubbed ScrollTrigger (`scrub: 0.5` or so); never hijack scroll. Transform and opacity. Each scene has its own idea; no blanket fade-up. Content must be readable without JS: hide things only from script, inside `gsap.matchMedia()` with `MQ.motion`.
- **Reduced motion** is a designed still version: no sticky runway (collapse the height), everything visible, no film starting by itself.
- **Film**: one shot per clip (no cuts inside), posters and old logos cropped out, under about 1.5 MB. Cover the picture with words only on a solid ground.
- **Phones** get their own composition. Check at 390 and 320 wide. The Apply button covers the bottom-right 3.25rem: keep controls and key text clear of it.
- WCAG 2.2 AA: text at least 14px (Tamil 15px), targets 44px, contrast 4.5:1 (3:1 large), one h1, headings in order, no text over a picture without a solid ground.

## Look before you report
`node lab/shot.cjs <page> [--vp d|w|t|m|s] [--at 0,10,20…] [--y …] [--reduced] [--lang ta] [--single] [--out dir]`, then open the image. It also prints console errors, sideways overflow, text under 14px and fps.

## Owner decisions (22 Dec 2026)
- The Correspondent is **Haroun Rasheed** (confirmed; replaces "Alhaj Abdul Azeez" from v4).
- The only school name shown is **Rightway Matriculation School**. The logo's ring lettering carries the earlier name, so `assets/brand/logo.webp` and `logo-160.webp` are the school's own artwork without the ring. The full original is `assets/brand/logo-source.png`; it is not shown on the site.
