# Motion list — Design Draft 01

The motion direction is cinematic in the narrative layer and restrained in the working layer. Motion must carry meaning: entrance, state change, evidence, or a physical relationship to the scene. It should not be a decorative layer applied to every card.

## 1. Tokens and rules

| Token | Value | Use |
|---|---|---|
| Base ease | `cubic-bezier(0.19, 1, 0.22, 1)` | Large movements, entrances, hover lifts |
| Soft ease | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Buttons, labels, small state changes |
| Fast feedback | 200–320 ms | Hover, colour, opacity |
| Medium | 350–600 ms | Lifts, masking, transforms |
| Slow | 900–1100 ms | Hero entrance, loader fade, major reveals |
| Principles | prefer transform + opacity; no layout thrash; no scroll hijacking; no continuous motion in the evidence column |

## 2. Implemented motion

### 2.1 Loader

- Three dots in a `∴` mark pulse at 1.6 s intervals with a 160 ms stagger.
- The loader is a light sky-gradient veil with deep-ink dots and copy.
- It stays for at least ~0.8 s after mount, then fades over 0.95 s and is removed.
- Under reduced motion the dots are static and the loader transition is suppressed.

### 2.2 Hero entrance

- Header: fade and a −8 px rise, 1.0 s, delay 80 ms.
- Kicker: fade and 22 px rise with a blur-to-sharp transition, 1.1 s, delay 160 ms.
- Title lines: same transition, 1.1 s, delays 230 ms and 330 ms.
- Subcopy: delay 470 ms.
- Round CTA: delay 590 ms.
- Footer (author, prototype, hint): fade/rise, delay 720 ms.
- The entire sequence starts after the loader clears: the sky and petal field are revealed first, then the interface assembles on top.
- The CTA's downward arrow carries a 4 px, 1.9 s nudge loop once the Hero is ready. The loop pauses on hover/focus while the scatter is active and is removed under reduced motion. Clicking or activating the button scrolls into Data Descent; the Hero no longer routes directly to the workbench.

### 2.3 Petal ring (Canvas 2D)

- **Field:** 240 petals on desktop and 120 on mobile. The desktop layers are 150 far, 70 mid, 20 foreground; the mobile layers are 76 / 34 / 10.
- **Geometry:** most petal centres sit in an annulus around the screen centre — inner radius 0.26× the short edge, outer radius 0.48×. About 10% are strays. The generator is seeded so the first frame is stable and reviewable.
- **Sprites:** each palette (pink, blush, white, cream, lilac) is pre-rendered once at 320×448 with a petal gradient, veins, a highlight, a soft edge and a subtle shadow. Soft and blurred copies provide depth of field for the mid and foreground layers.
- **Float:** the ring rotates very slowly around the centre (base 0.0035 rad/s, per-petal factor 0.8–1.25). Each petal has a tiny independent bob (about 2–10 px) and a flutter that narrows its horizontal scale through a cosine cycle.
- **Falling strays:** roughly 10% of petals detach through a staggered delay, fall at 5–17 px/s with a lateral sway, and wrap from the bottom back to the top. The ring itself stays in place.
- **Dust:** 160 desktop / 80 mobile tiny white and cream specks drift slowly and twinkle.
- **Pointer wind:** the pointer is smoothed. Petals within about 180 px are pushed out by up to 34 px, brightened and slightly enlarged; the effect decays with distance.
- **Scatter:** hover/focus on the arrow CTA sets a dispersed target. Each petal receives a radial outward displacement (0.12–0.54× the short edge) plus a small tangential swirl and extra spin; the scatter value eases at 6.2 per second. Releasing the CTA returns the ring to its rest arrangement. The CTA circle turns gold during hover/focus.
- **No Canvas 2D:** the real sky photograph and full content remain; the petal layer is omitted and the loader is dismissed.
- **Reduced motion:** the canvas draws one static frame of the ring; orbit, bob, flutter, falling strays, pointer wind and scatter do not run; the loader and entrance transitions are suppressed.
- **No WebGL** is used by the current Hero. The previous Three.js point-cloud scene is archived with the old draft.

### 2.4 Daylight shell

- A fixed layer on every route uses the Hero's sky photograph, sunwash, mist and film grain. It sits behind the route content.
- The ambient petal canvas reuses the Hero's petal sprites at 28% of the Hero count (roughly 68 desktop / 34 mobile petals) and 30% of the dust, with pointer input disabled. The canvas is held at 0.58 opacity in CSS, multiplied by `--sky-ambient`; on Home that factor is 0 while the Hero covers the sky and rises with the Hero's scroll, so the Hero's own 240/120-petal canvas is the only field at the top.
- As a route scrolls, the ambient petal opacity falls from 0.58 toward about 0.046, the sun moves and fades, a moon and generated star tile fade in, the night gradient rises and the sunwash fades out. The values come from unitless custom properties on the document, written from scroll progress on one requestAnimationFrame.
- **Sky clock:** the sun travels clockwise from 2 o'clock to 5 o'clock and fades out at the end; the moon travels clockwise from 8 to 9 and fades in through dusk. The positions use an ellipse centred on the viewport (42% horizontal / 44% vertical radii) and are written as `--sun-x`, `--sun-y`, `--sun-opacity`, `--sun-scale`, `--moon-x`, `--moon-y` and `--moon-opacity`. A warm `--sky-dusk` wash peaks at the midpoint; the middle cloud bank translates left/up and zooms with `--sky-cloud-x`, `--sky-cloud-y` and `--sky-cloud-scale`. Stars use a delayed `--sky-stars` fade.
- On Home the clock runs from the top of the Hero. The Hero is transparent over the shared fixed sky (its own sky image is a hidden loader preload and its sunwash/mist remain above the shared layer), so the clock is visible immediately and continues into Data Descent. The shared ambient petal field fades in as the Hero scrolls away; other routes use their full scroll range.
- About's ink tokens are interpolated to cream with `--sky-text-night` over a short late-scroll window (roughly 57–66% of the page); the window is kept narrow to avoid a long mid-grey type state. A dark veil and soft text shadow fade in with the same switch so the passing sun and moon do not erase the copy. The top bar stays light glass throughout.
- The Hero's own 240/120-petal canvas remains in place on the top of the homepage. The shared ambient layer still runs behind the Hero but is opacity-gated to zero at the top and fades in through the handoff.
- Page materials sit above the shell: Workbench uses a near-opaque cream ledger sheet (97% fill), Report uses paper, About uses the open sky, and the Hero/Data Descent use the region directly.
- Reduced motion draws one static frame of the ambient field; the sky clock still advances with scroll as a state change rather than an autonomous loop.

### 2.5 Data Descent

- **Pinning:** the homepage contains one 700svh section with a 100svh sticky stage. Scroll progress across the section maps linearly to the six chapters. Scrolling is native; the wheel and touch gestures are not intercepted.
- **Ambient scene:** the Canvas 2D is transparent and sits over the shared sky; it adds an ink tunnel of 22 perspective rings, 36 faint radial filaments and 150 gold dust points, plus a soft cream lens behind the instrument. Rings and points move with scroll and a slow time value; no assets are loaded.
- **Instrument:** the foreground ring rotates at 0.022 rad/s. The chapter pattern is data-driven: 768 points for Rows, 12 normalized read-rate bars for Window, four content-share bars for Driver, the 12-point anomaly series plus a dashed median ring for Exception, and five insight-colour arcs for Receipt. The skeleton, ticks and ink/gold data marks use the light-theme colours; they stay constant as a system.
- **Chapter change:** the next pattern is drawn over the current one during the final 18% of a chapter; by the time the chapter copy changes, the new ring is fully formed. The copy enters with a 0.9 s fade, rise and blur-to-sharp transition.
- **Chapter rail:** a labelled list of six markers at ≥1400px, compact tick marks at 900–1399px, hidden below 900px. Clicking a marker scrolls smoothly to the matching progress. The cover's "Scroll to descend" button jumps to Rows.
- **Night handoff:** as the shared background darkens, the broad cream `--dd-veil` fades to 6% of its daylight strength and a cream glass backing fades in behind the active copy; the header fades to light glass and the rail is always a light glass strip. The ring, lens, ink marks and copy stay dark-on-light. The sun moves behind the stage from 2 toward 5, the cloud bank pans, and the moon rises toward 9; the band of dusk sits behind the scene around the middle of the section. The background change is driven by page scroll, not by a new animation loop.
- **Runtime:** the scene loop is created only when the section intersects the viewport and removed when it leaves. The Hero petal loop skips drawing when the Hero is off-screen. Neither loop runs a second instance.
- **Reduced motion:** the scene draws one static frame and updates only on scroll or resize; the copy and scroll transitions are suppressed; rail and cover jumps use instant scroll.
- **No Canvas 2D:** the stage, chapter copy, transcript, rail and CTA remain; only the scene layer is absent.

### 2.6 Workbench and report transitions

- Insight adoption: button colour/border/box state transitions over 300 ms; the count and header update immediately.
- Configured requests: Window, Skills, Evidence and Report state is applied when the configurator hands off to the Workbench; the report then reflects the same state, without a separate entrance animation. Evidence-row order/count and report sections (charts, closing, method) update as a state change.
- Report card hover: 3 px lift and deeper shadow, 450 ms.
- Report title/summary editing: textarea auto-height; the status chip updates immediately.
- Toolbar buttons, language toggle and navigation links: 250–300 ms colour/background transitions.
- No card-level fade-in on scroll; no scroll-linked motion in the evidence list.

### 2.7 Skills Configurator

- **Route and steps:** `#/configure` is a full-viewport route over the shared daylight shell. The four-tab step strip and Next change steps. Options are native radio groups and checkboxes; radio groups use native arrow-key selection. Wheel and touch option cycling is deliberately not captured, so the page keeps native scrolling.
- **Evidence artifact:** a Three.js WebGL scene renders 768 data marks in twelve latitude rings, twelve equator ticks, five colour-coded Skill nodes, three nested Evidence shells and a stack of cream report sheets. The artifact rotates slowly and pulses on state change.
- **Option response:** the selected Window week set changes the marks and ticks between gold and quiet blue-grey; Skills change node colour, scale and opacity; Evidence changes shell opacity/count and the outer ember shell for Caveats first; Report changes one, two or three report sheets. The live KPI updates immediately.
- **Step response:** the camera pushes and tilts between step views; a clipped CSS circle reveal and a short content rise pass over the stage. The final Report step lifts a cream finish panel with the selected request.
- **Runtime:** the WebGL renderer is capped at pixel ratio 2. Updates and rendering are skipped while the stage is off-screen or the tab is hidden; geometry, materials, the generated paper texture and the renderer are disposed on route unmount.
- **Reduced motion:** the artifact snaps to a static step view; auto-rotation and camera interpolation stop; CSS animations and transitions are disabled. There is no continuous drawn motion.
- **Fallback:** when WebGL cannot initialize, the stage retains a static CSS evidence diagram; the options, KPI and finish flow remain usable.

## 3. Reference mapping: current and next

### 3.1 Lilac Arbor — petal ring (adapted, implemented)

The original point-cloud hero established the interaction grammar: a field that fills the edges, a dark centre for the type, a loader that gives the scene time to form, cursor push + brightness, drifting petals, and a CTA hover that disperses the field and lets it reassemble.

The approved Hero keeps that grammar, then reinterprets it for the owner's new direction:

- the night point-cloud canopy becomes a **daylight petal ring**;
- the petals are individually rendered sprites with veins and depth-of-field blur, in the soft palette shown in the approved comp;
- the ring shape is the primary composition: most petals form a rough circle around the central reading field;
- the CTA uses a deep-ink down-arrow circle and the scatter is a radial/tangential gust; the arrow's click is a scroll gate into the narrative, not a route jump;
- there is no audio, external petal footage or reference media in the current build.

The previous Three.js implementation is retained only as the archived night draft.

### 3.2 Alpine Tower Ride — Data Descent (adapted, implemented)

Implemented structure:

- after the hero, a pinned stage over a long scroll area;
- scroll progress maps to six chapters from Surface → Rows → Window → Driver → Exception → Receipt;
- each chapter has an index label, a title, a body, a metric line and a data-driven ring state;
- the background is the shared daylight shell with an ink tunnel and cream lens; the instrument is built from the fixed sample values;
- the shared shell moves to night as the page descends, with the copy moving onto a cream glass card and the petals fading;
- the sequence ends on the receipt ring and the configurator CTA;
- input is continuous native scroll with a chapter rail for jumps, not gesture-stepped scroll capture;
- reduced-motion variant keeps the pinned narrative but draws a static scene, with instant chapter jumps.

The reference's video-frame cache (MP4Box + VideoDecoder) is not used. This is a procedural Canvas 2D interpretation of the reference's chapter grammar, not a copy of its imagery or motion track. A future pass can still add photographic stills or clips, but the current section is self-contained and asset-free.

### 3.3 Autoforge / car configurator — Skills Configurator (implemented and wired)

Implemented structure:

- a full-viewport route in the shared daylight system with four steps: **Window**, **Skills**, **Evidence**, **Report**;
- the Window step carries a **Data source** row: current file, Upload/Replace CSV and Use sample; it opens the import dialog without changing the four-step model;
- the top segmented control and the Next action change step; radio groups use native arrow-key selection; Skills are checkboxes;
- choosing an option animates a central Three.js evidence artifact and the live KPI — marks, ticks, Skill nodes, evidence shells and report sheets all respond;
- step transitions use a clipped circle reveal, a camera push and a light finish panel;
- the Finish state opens the workbench;
- the four choices and the current dataset are applied to the local deterministic engine; Workbench finds, KPI/chart data, evidence rows and Report sections change with them;
- reduced-motion variant: the artifact snaps to a static view and CSS motion is removed.

The intended wheel/touch option cycling is not implemented because it would intercept native scrolling and conflict with the site's no-scroll-jacking rule. The interaction model and transition grammar are the reference; the form is not a car configurator. The choices now drive the local deterministic engine for Workbench and Report, on the bundled fixed sample or a local upload.

### 3.4 Data import dialog (implemented)

- the dialog appears above the Configurator: the scrim fades and a cream panel rises 14 px while scaling from 0.985, over 0.38 s; no camera or arc movement;
- drop-hover changes the dashed border and background; the file summary scans through status, field mapping and validation in place;
- mapping selects and validation rows update without row entrance animations; errors use an alert region;
- the body scrolls independently while the footer with Cancel and Use this table stays fixed;
- applying closes the dialog and updates the source row, KPI and artifact; Finish then carries the dataset to the Workbench/Report labels;
- reduced motion removes the scrim/panel animation and CSS transitions; focus moves into the dialog, Tab is trapped, Escape/scrim closes, and focus returns to the source button.

## 4. Performance and fallbacks

- Desktop target: 60 fps for the hero; mobile target: 30 fps+.
- Canvas pixel ratio capped at 2. Petal counts drop from 240 to 120 on mobile; heavy blur is baked into sprites rather than applied every frame. The Data Descent draw count is bounded by the six chapter patterns (largest: 768 points) plus the background tunnel.
- The Skills Configurator uses one Three.js scene. The sample has 768 points, twelve ticks; an upload scales the point density and week ticks to the table (bounded). The scene has five nodes, three wire shells and at most three sheets. Its renderer is capped at pixel ratio 2, skips rendering while off-screen, and releases all GPU resources on unmount. The generated paper texture is in code; no new image is loaded. A dataset change recreates the scene once and disposes the previous one.
- The Hero petal loop stops drawing when off-screen, and the Data Descent loop is created only while its section intersects the viewport. The shared ambient petal loop uses a reduced count and minimal dust. All loops are cancelled on unmount; requestAnimationFrame also throttles hidden tabs.
- The sky state writes its custom properties (night, text, dusk, stars, sun, moon, clouds) on scroll via one rAF; it does not start an animation loop. A ResizeObserver on the document catches page-height changes after route or report updates.
- Reduced motion stops all continuous petal motion and entrance transitions.
- No Canvas 2D: the real sky photograph and full content remain.
- No Canvas 2D in Data Descent: chapter copy, metric, transcript and navigation remain.
- No WebGL: the Skills Configurator's options, KPI and finish panel remain, and a static CSS fallback occupies the artifact window.
- No network is required at runtime: fonts, the sky photograph and the résumé are embedded; reference imagery is not used.
- Future tests: measure FPS in the target desktop and mobile profiles, Lighthouse/CLS for the page, and bundle/font budgets for the final build.

## 5. Motion QA checklist

- [x] Hero: light loader, entrance, ring float, strays, pointer wind, CTA scatter/reassemble.
- [x] Hero: reduced-motion static frame.
- [x] Hero: down-arrow scroll gate (stays on `#/`, lands at Data Descent); no direct Workbench link in the Hero.
- [x] Background: day-to-night progress on every route and petal fade verified at the top and bottom of Home, Workbench, Report and About; Home starts its clock at the Hero.
- [x] Hero sharing: the Hero's background is transparent over the shared sky, its duplicate sky image is hidden, the shared sun/moon layers exist, and the ambient petal factor is 0 at the top.
- [x] Sky clock: QA checks the sun at 2 o'clock and the hidden moon at 8 at the start, dusk/sun descent and moon visibility at the chapter midpoint, and the sun at 5/opacity 0 plus the moon at 9/opacity 1 at the end; cloud position changes by the end.
- [x] About: night typography state, the short scroll threshold and the night veil/text shadow reviewed at intermediate progress.
- [x] Day, dusk and night screenshots refreshed with `scripts/night_states.mjs`.
- [x] Data Descent: forward chapter thresholds, chapter rail jumps, reverse scroll, six chapter titles, end state and final configurator CTA. The rail-jump half of the QA runs with reduced motion after the default-motion Hero scroll check, making the instant landings deterministic.
- [x] Data Descent: reduced-motion rendered state.
- [x] Workbench: adopt/un-adopt updates exactly the count and report.
- [x] Report: edit, export, and empty states.
- [ ] Report: print physical output checked page by page.
- [ ] Hero: no-Canvas 2D path visually checked.
- [ ] Data Descent: no-Canvas 2D path visually checked.
- [x] Skills Configurator: four-step flow, option changes, KPI values, radio arrow keys, reduced-motion state, finish panel, Workbench handoff and the 3D artifact rendering.
- [x] Configurator → engine: a configured two-week window, three Skills, headline evidence and decision memo reaches the Workbench (3 findings, 3 evidence rows, recomputed KPIs) and the Report (no charts, closing or method); caveat-first evidence and the working brief also reach both surfaces. The Workbench Configure link is present.
- [x] Data import: schema inference maps six of seven required fields, the missed leads column is corrected manually, invalid apply is blocked, an 8-week upload exposes two Window options, and the uploaded source reaches Workbench/Report labels and the report source line; Use sample restores the 12-week sample. A non-numeric metric blocks apply with an error; Escape closes the dialog. The 390 px dialog has no horizontal overflow.
- [x] No horizontal overflow at 1440, 1024, 768 and 390 on the tool screens, the Hero, the configurator (including its finish panel), and the home page with Data Descent.
- [ ] No horizontal overflow at 320.
- [x] No page errors and no external network requests in the offline build.
