# Corollary / 明析

> **Every conclusion has a receipt.**  
> 每个结论，都有据可查。

**Design Draft 01 — Daylight Unification**

**Live draft:** [https://corollary.mingxi-corollary.workers.dev/](https://corollary.mingxi-corollary.workers.dev/)

This is a concept for an evidence-first AI analyst, built as both a product prototype and a long-term personal portfolio. Upload a table; get the changes, the causes, the caveats, and a report you can edit. The product's promise is that every number stays traceable.

The current design draft contains the revised Hero direction, the capability card, the written example primer, the Data Descent homepage chapter, the four-step analysis setup, the illustrated How to use guide, the insight workbench, the report and the mobile views. The configurator is wired to a local deterministic engine: its Window, Skills, Evidence and Report choices recompute the Workbench and Report from the bundled sample or a CSV uploaded in the browser. This final pass removes all personal information from the public site and project sources: there is no About page, résumé, photograph, email, phone number, school or GitHub link. The homepage also explains what the page can help users do, who it is for, its current scope and its limits, followed by a plain-language primer for the fictional example. A separate product case at `#/case-study` covers the target user, problem, goals, core flow, tradeoffs, priorities, metrics, privacy, FAQs, limits and next steps.

## Hero 02 — what changed

The owner reviewed the night point-cloud hero, then directed the Hero toward **petals falling through a real blue sky**, with more petals distributed in a rough **circular ring** around the title. That approved direction is now implemented:

- real sky photograph (Pexels #11234523 by Aleksandr Gorlov) behind the content;
- a procedural petal field with 240 petals on desktop and 120 on mobile, mostly around a circular ring, with a small set of falling strays;
- deep ink-blue title and navigation, gold emphasis, dark-ink CTA circle;
- light frosted-sky loader;
- pointer push + brightening, CTA hover/focus scatter, spring-like return;
- the down-arrow action is now the explicit scroll cue into Data Descent, with a gentle nudge animation; the Hero no longer contains a Workbench link;
- the Hero now sits over the shared fixed `Daylight` sky rather than painting a separate opaque sky; its own sky image remains only as a hidden loader preload, while its approved sunwash/mist stay as local atmosphere;
- reduced-motion static petal frame;
- no WebGL in the Hero; the current petal layer is Canvas 2D.

The previous night point-cloud concept is archived at [`archive/design-draft-01-night-garden.html`](archive/design-draft-01-night-garden.html). The working direction comp for the approved Hero is in [`concepts/hero-sky-02/`](concepts/hero-sky-02/README.md).

## Daylight unification — current direction

The owner's latest direction is that the whole site should share one visual world. After reviewing the Data Descent pass, the owner chose **full-site unification leaning toward the Hero's bright sky and petals**. The earlier split between a daylight Hero and a dark instrument is retired.

What that means in the build:

- **One environment.** A fixed `Daylight` layer sits behind every route. It reuses the Hero's real sky photograph, sunwash, mist and a lighter field of procedural petals. As the current page scrolls from top to bottom, the shared sky moves from daylight through dusk to a star-and-moon night, while the sakura petals remain visible.
- **The sky clock.** The sun travels clockwise from the 2 o'clock position to the 5 o'clock position and fades out as it arrives; a warm dusk peaks around the middle of the scroll; the moon rises clockwise from 8 o'clock to 9 o'clock; the middle cloud bank pans left and up with a slight zoom. Positions use the viewport centre as the clock. On Home the clock now starts at the top of the Hero because the Hero shares the same fixed sky; the Hero's own 240-petal canvas and local sunwash/mist remain in front. The shared ambient petal field is hidden while the Hero covers the sky and fades in as the Hero scrolls away, so the approved top-of-page petal count is preserved.
- **One palette.** The global tokens are now light: deep ink `#061d31` for text, cream `#f8f3e8` / pale sky `#eff7fe` for surfaces, Hero gold for emphasis, and dark print variants of signal, ember, ice and lilac for data.
- **One page grammar.** Each page's top bar is light glass with ink typography; the same serif, mono and UI faces run through every screen. The Hero remains the full-bleed sky cover.
- **Different materials, same world.** The Workbench is a rounded translucent glass ledger sheet set on the sky, keeping dense data readable. The Report is a rounded frosted-glass paper on screen and prints white. Data Descent uses a rounded frosted reading card with example charts; the How to use guide adds real annotated UI screenshots.
- The sun/moon clock, the dusk, the cloud drift, the Hero's shared-sky handoff, the Skills Configurator's artifact/finish panel and the new data-import dialog have not yet had a dedicated owner visual review; that is the next thing to review.

## Data Descent — the new homepage chapter

After the sky, the homepage now continues into a bright-to-night, scroll-driven chapter: **the number is the last thing**. The user scrolls through the table that produced the report, not through a product feature list. The section is one pinned stage over a long scroll area; it does not capture the wheel or snap the page. The shared background moves from day to night as the page descends, while the data ring and its cream lens remain lit.

The six passages are:

1. **Surface** — 768 rows, 12 weeks, 10 fields; the setup.
2. **Rows** — 768 marks in twelve concentric rows; data before meaning.
3. **Window** — the four-week window comparison as twelve radial read-rate bars; the latest four weeks glow.
4. **Driver** — four content types as radial bars, with video taking most of the lead decline in the signal colour.
5. **Exception** — the twelve-week video × recommendation series, with the 23 November dip picked out in ember against the median ring.
6. **Receipt** — the five insight colours resolve into one ring; the section hands off to the configurator.

Implementation details:

- `DataDescent.tsx` owns the sticky stage, scroll progress, chapter state, chapter rail and the three navigation paths (brand back to top, chapter jump, final configurator CTA).
- `DataDescentScene.tsx` draws the scene in Canvas 2D on a transparent canvas. The shared Daylight layer supplies the sky and petals; the scene adds an ink tunnel of perspective rings, radial filaments, 150 dust points and a soft cream lens behind the instrument. There is no WebGL and no new image or video asset.
- The foreground instrument is driven by the fixed sample values in `raw`. The current chapter's ring crossfades into the next over the final 18% of the chapter, so the ring change and the copy change arrive together. The per-chapter accent uses the light-theme gold / ink / ice / signal / ember variants.
- The chapter rail is a labelled list at 1400 px and wider, a compact tick rail from 900–1399 px, and hidden below 900 px. On narrow screens the instrument moves to the top and the chapter copy sits at the bottom.
- The Canvas scene is paused when the section is off-screen, and the Hero petal loop skips drawing when the Hero is off-screen. The Data Descent reduced-motion state draws a static scene and updates only on scroll or resize.
- The shared day-to-night atmosphere is driven by the page scroll: the night overlay, dusk wash, sun, moon, stars, cloud drift and ambient petal fade are all states of `Daylight`; the current chapter copy gets a cream glass backing late in the descent so its ink text stays readable against the night. On Home this clock starts at the top of the Hero, which is now transparent over the same sky.
- The copy is exposed as a live region and a screen-reader-only transcript. The chapter rail uses `aria-current="step"`.

## Skills Configurator — configure the run

After the receipt, the final arrow now leads into a full-viewport **Skills Configurator** at `#/configure` rather than opening the workbench directly. It configures a request in four steps:

1. **Window** — recent 4 vs prior 4, recent 6 vs prior 6, or recent 2 vs prior 2;
2. **Skills** — the five Skills, each with its own description and colour;
3. **Evidence** — full evidence, headline evidence, or caveats first;
4. **Report** — decision memo, working brief, or full report.

The top segmented control and the Next action change steps; the options themselves are native radio groups and checkboxes. Radio options use the browser's arrow-key selection. Selecting an option updates a live KPI and the central evidence artifact. On the Report step a light request panel lifts over the artifact and summarises the four choices; **Enter workbench** applies the request and opens `#/workbench`. The Configurator has no Workbench link in its own topbar, so Finish is the way through; the Workbench's new **Configure** link returns to the configurator.

The **evidence artifact** is the site's only WebGL scene, built with Three.js:

- for the bundled sample, 768 marks drawn as twelve latitude rings; uploaded tables scale the ring count and mark density to the table;
- one tick per available week and a window ring, with included weeks set in gold;
- five colour-coded orbit nodes, one per Skill;
- three nested evidence shells whose opacity and count follow the Evidence choice;
- a stack of cream report sheets whose height follows the Report choice.

The camera pushes and tilts between steps; a clipped circular reveal, a fading stage, and the rising finish panel carry the transition. When WebGL cannot start, a static CSS fallback keeps the stage visually present. Under `prefers-reduced-motion`, the artifact snaps to a static state, camera motion stops, and the CSS transitions are removed.

The Window options are generated from the table's weeks. Four to seven weeks exposes only recent 2 vs prior 2; eight to eleven weeks adds recent 4 vs prior 4; twelve or more weeks adds recent 6 vs prior 6, which uses the latest twelve weeks. The anomaly scan still sees every week in the table. The Window KPI counts actual rows in the selected weeks.

On the Window step, the **Data source** block shows the current table and opens an import dialog. The dialog accepts CSV/TSV/TXT (comma, semicolon, tab or pipe delimited), up to 4 MB, 20,000 rows and 104 weeks. It decodes UTF-8 with a GB18030 fallback, uses Monday–Sunday weeks, and requires at least four weeks. Required fields are date, content type, channel, impressions, reads, leads and spend; topic, engagements and new follows are optional. Headers are matched through Chinese/English aliases, and the field selects let the user correct any missed mapping. Validation reports row-level date and number errors, duplicate mappings, missing required fields, and category limits (8 content types, 8 channels, 50 topics). The uploaded table can be replaced or reset to the bundled sample at any time before Finish.

`src/lib/dataset.ts` parses either the bundled sample or an uploaded table, infers the field map and normalizes the rows. `src/lib/analysis.ts` aggregates the selected periods, builds the KPI/chart payloads, scans the full available history for the anomaly, and generates alternate-window insight and report copy in both languages. The Workbench and Report read that analysis: selected Skills define the active findings, Window changes KPIs/comparisons/charts, Evidence changes what is shown or the order of caveat and evidence, and Report changes what the report includes. For generated requests, the Workbench lede is composed from the active finding clauses (performance, mix, cost) in up to three sentences; the Workbench report preview and the Report title/standfirst are rebuilt from the adopted subset. They no longer merely concatenate finding titles. Generated actions now use the table's own segments instead of generic advice: Trend names the content × channel with the largest material read-through move and its point change (or the offsetting pair when the overall rate holds); Driver names the largest channel contributor inside the driver content and its share of that content's net lead change; Anomaly includes the gap to its median; Structure quantifies the chosen channel's added leads and sets a cost-per-lead cap; Efficiency names the costliest active content × channel segment, its cost per lead and spend share. Generated caveats name the real driver/source instead of sample-only labels, and topic guidance appears only when a topic column was mapped. The default 4-week review with all Skills keeps the authored review copy **only for the bundled sample**; uploads, alternate windows and skill subsets use generated copy. The Workbench and Report switch their source labels and dataset title for an upload; the Report method and source line name the file.

Evidence modes are concrete: **Headline evidence** keeps one evidence point per finding and still shows the caveat; **Caveats first** moves the caveat above the evidence; **Full evidence** keeps all three points and the caveat. Report modes are concrete too: **Decision memo** drops charts, the closing quote and the method note; **Working brief** keeps charts and the closing but drops the method; **Full report** keeps everything. Source and prototype labels remain in every mode.

The data stays local. The Configurator chip reads **Local engine · fixed sample** or **Local engine · uploaded CSV**; the Workbench and Report switch their own source labels. After **Enter workbench**, an uploaded table, the applied Window/Skills/Evidence/Report request and the adopted subset are stored in this browser's IndexedDB and restored on reload. **Use sample** + **Enter workbench** removes the saved upload. Only uploaded sessions are persisted: a sample-only configuration resets to the default review on reload, and report title/standfirst edits are not stored. Extra columns are ignored, only the ten known fields can be mapped, and there is no server-side storage or account system.

Data Descent remains the fixed-sample narrative scene; the configurator's request and an uploaded table change the Workbench, Report and generated copy, not the homepage chapter.

## Open the draft

Open `design-draft-01.html` directly in a browser. It is a single self-contained file: JavaScript, CSS, fonts and the sky photograph are embedded. The same output is produced by `pnpm build` at `dist/index.html`. The offline QA run loaded it from `file://` with the network disabled and found no external requests. The public site has been redeployed after the privacy, guide, glass and sakura pass.

To review the product flow:

1. Start at the petal-ring hero.
2. Move the pointer through the petals to see the local push/brighten.
3. Hover or keyboard-focus the round down arrow to scatter the ring; leave it to let the petals return.
4. Click or activate the down arrow to scroll into Data Descent; the hero no longer jumps directly to the workbench. As the page descends, the sun moves clockwise from 2 o'clock toward 5, a warm dusk passes through, the clouds drift, and the moon rises from 8 o'clock toward 9 while the petals thin out.
5. Follow the six passages, or use the chapter rail on a wide screen. Follow the final arrow to the Skills Configurator. On the Window step, keep the synthetic sample or upload your own CSV; work through Window → Skills → Evidence → Report, and use Enter workbench; adopt or un-adopt findings, open the report, edit the title/summary, export Markdown or print.

## Deploy to Cloudflare

The site is live as an assets-only **Cloudflare Worker** named `corollary`, using the account's `workers.dev` subdomain `mingxi-corollary`: [https://corollary.mingxi-corollary.workers.dev/](https://corollary.mingxi-corollary.workers.dev/). There is no Worker script or server-side data store; Cloudflare serves the built `dist/index.html` static asset over its edge network. `wrangler.jsonc` is the deployment source of truth.

```bash
pnpm exec wrangler login
pnpm run deploy:cloudflare        # typecheck, build, then wrangler deploy
pnpm run deploy:cloudflare:dry    # build and verify the upload manifest without deploying
pnpm run check:live               # live HTTPS smoke: hero, workbench, report, guide, privacy, console and external-request checks
```

Wrangler stores the OAuth credentials in the user-level Cloudflare config, not in this repository; `.env` / `.env.local` are ignored for token-based deployments. `COROLLARY_LIVE_URL` can point `check:live` at a different host once a custom domain is bound. The default `*.workers.dev` address is the only public hostname configured at the moment; no custom domain is attached.

## What is in this round

- **Hero / Petal Ring** — the shared fixed sky behind the content, a 240/120-petal circular field, petal sprites with depth-of-field blur, slow float/flutter, falling strays, pointer wind, hover/focus scatter, light loader, reduced-motion frame and a no-canvas fallback. Its separate sky image is now only a hidden loader preload, and the ambient petal field fades in as the Hero scrolls away.
- **Hero narrative gate** — the round down-arrow action scrolls into Data Descent instead of opening the workbench; the top navigation no longer carries a direct Workbench link. The workbench is reached through the configurator or the Data Descent header.
- **Data Descent** — a sticky, native-scroll, six-chapter descent from the table to the receipt, with a Canvas 2D data instrument built from the actual fixed sample values, chapter-specific accents, a chapter rail, a reduced-motion static state and a final configurator CTA.
- **Daylight shell** — a fixed shared sky and ambient petal field behind every route, light global tokens, and light glass top bars.
- **Scroll atmosphere** — each route moves from daylight through dusk to a moon-and-star night as it scrolls; the sun moves clockwise from 2 to 5 and disappears, the moon rises clockwise from 8 to 9, the cloud bank shifts, and the ambient sakura petals remain visible across every route.
- **Skills Configurator** — a full-viewport four-step request flow: Window, Skills, Evidence and Report; a data-source block; a local CSV import/mapping dialog; a live KPI; a Three.js evidence artifact; circle-reveal and camera transitions; a light finish panel; a reduced-motion state; and a Finish state that applies the request and opens the workbench.
- **Deterministic engine** — browser-side dataset parsing, schema inference and validation, period aggregation; per-window KPIs, content/channel/topic groups, weekly series, anomaly scan and chart payloads; bilingual insight templates and report copy; Workbench and Report reflect the active Window, Skills, Evidence and Report choices. The anomaly baseline uses every week in the current table.
- **Local session restore** — after Finish, the uploaded table, applied request and adopted subset are saved in IndexedDB in this browser. Reload restores the upload and its framing; Use sample then Finish deletes the saved upload. Sample-only sessions and report edits remain ephemeral.
- **Workbench** — dataset meta, Agent plan, Skills list, four KPIs, the selected evidence-backed findings (five by default), adopt toggles, report counter, report preview and method notes, presented on a cream ledger sheet over the sky.
- **Report** — a paper surface held against the same sky: editable title and standfirst, evidence blocks, charts, next steps, method and source notes, empty state, Markdown export, print styling.
- **Guide** — a complete illustrated How to use page with six annotated UI screenshots, seven plain-language steps and a glossary. The About page and all personal information have been removed.
- **Bilingual** — English and Chinese, including the sample analysis, charts, reports and interface.
- **Responsive** — desktop, laptop, tablet and 390 px mobile layouts.
- **Offline** — Latin fonts, Chinese subsets, the sky photo and the guide screenshots are bundled into the production file.

## What is not in this round

- Server-side storage, accounts or cross-device sync. Uploads are restored from this browser's IndexedDB; a sample-only configuration still returns to the default review on reload, and report title/standfirst edits are not saved.
- Arbitrary schema support beyond the ten mapped fields: extra columns are ignored, dates are limited to the documented formats, and there is no multi-file join or SQL layer.
- Free-form Q&A over a table.
- A full case study, research/evaluation report, PRD, or interview script.
- Real-user testing. The default sample is synthetic, and the prototype labels uploaded analyses as design drafts rather than production analyses.
- A separate owner review of the sun/moon/dusk choreography, cloud drift, the Hero's shared-sky handoff, the Skills Configurator, the upload/mapping dialog and the generated copy.
- **Real petal footage** — the Hero currently uses the procedural petal system from the approved design comp. A live-action petal-video layer was selected earlier in the discussion, but the approved comp and this implementation use the stylised field. Swapping in real footage remains an open asset decision.
- Custom domain, CI-on-push deployment and repository rename. The site is live at its default Cloudflare `workers.dev` address; no custom domain, GitHub repository name change or automated push deployment has been configured.

## Design notes

- [Design strategy](docs/design-strategy.md)
- [Page logic](docs/page-logic.md)
- [Motion list](docs/motion-list.md)
- [AI collaboration log](docs/ai-collaboration-log.md)

## Stack and build

- React 19 + Vite 8 + TypeScript 7
- Three.js for the Skills Configurator's 3D evidence artifact; Canvas 2D petal field and Canvas 2D data-descent instrument; CSS custom properties; native SVG charts
- A browser-side data-import layer (File API, UTF-8/GB18030 decode, delimiter sniffing, header inference, field mapping and validation) plus a deterministic analysis engine; Workbench and Report both read its output
- GSAP remains installed for future scenes, not used by the current build
- Playwright with the installed Edge browser for screenshots and QA
- Python 3 for the synthetic dataset and CJK font subsetting
- Cloudflare Workers Static Assets (Wrangler 4.174.0) for the live HTTPS deployment

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm build
node scripts/shoot.mjs
node scripts/shoot_descent.mjs
node scripts/shoot_daylight.mjs
node scripts/shoot_configurator.mjs
node scripts/shoot_upload.mjs
node scripts/hero_states.mjs
node scripts/night_states.mjs
node scripts/qa.mjs
pnpm run check:live
```

`pnpm build` produces a single `dist/index.html`; `scripts/qa.mjs` exercises offline loading, hero rendering (including reduced motion), the Hero scroll gate and removed direct Workbench link, the Hero sharing the Daylight clock (transparent background, hidden duplicate sky, shared sun/moon layers, ambient field hidden at the top), the sun/moon positions at the start, dusk and end, cloud drift, Data Descent chapters and rail jumps, the configurator's four-step flow, option/KPI state, radio arrow keys, reduced motion, the configured Workbench (two-week window, three Skills, headline evidence, decision memo), the configured Report (memo, evidence, no charts/method), caveat-first evidence and the working brief, adoption, export, the empty-report state, the CSV upload dialog (schema inference, manual remapping, invalid-value blocking, source propagation to Workbench/Report and Use sample), the generated synthesis (Chinese and English ledes/standfirsts are summaries rather than title lists; the bundled sample keeps its authored lede), the adopted-subset report preview/title/framing, data-derived action suggestions (segment names, point changes, channel contribution shares, median gaps, added leads, cost caps and the costliest segment, in Chinese and English), local IndexedDB session restore across reload (upload, Window, Skills, Evidence, Report mode, adopted subset) and clearing via Use sample, and horizontal-overflow checks at 1440, 1024, 768 and 390 px. The QA run requires a built `dist/index.html` and a local Edge installation. `scripts/night_states.mjs` captures the day, dusk and night states; `scripts/shoot_configurator.mjs` captures the configurator states and the configured workbench/report; `scripts/shoot_upload.mjs` captures the upload dialog (desktop and mobile) and the uploaded Workbench/Report.

## Project map

```text
src/
  components/       Daylight, Hero, HeroPetals, DataDescent, DataDescentScene, Configurator, DataImportDialog, EvidenceArtifact, Workbench, Report, Guide, GuideNote, DescentExample, charts
  lib/              i18n, formatters, dataset parser/schema inference, deterministic analysis engine, IndexedDB session store, Data Descent chapters, configurator options, synthetic sample content, guide copy
  styles/           light global tokens, daylight shell + page-level CSS, data-import dialog CSS
  assets/           Hero sky photograph, generated star tile, self-hosted CJK font subsets
data/               synthetic CSV + analysis payload
docs/               design notes
scripts/            data, font, guide screenshot, screenshot and QA scripts
concepts/           approved Hero direction comp
shots/              review screenshots from the latest pass
```

## References and provenance

The visual quality bar remains the three cases supplied for the project:

- [Lilac Arbor / fernhollow](https://motionsites.ai/design/fernhollow) — the original midnight Hero and the petal-density / hover-scatter reference; the approved Hero replaces the point-cloud canopy with a blue-sky petal ring.
- [Alpine Tower Ride](https://motionsites.ai/design/alpine-tower-ride) — the scroll-driven, chaptered ride; the pinned stage, chaptered notation and ending hand-off are adapted for Data Descent.
- [Autoforge](https://motionsites.ai/design/car-configurator) — the four-step stateful interaction grammar behind the Skills Configurator.

The earlier three cases ([Yacht Charter](https://motionsites.ai/design/yacht-charter), [Deepfrost](https://motionsites.ai/design/cabin-tour), [Autoforge](https://motionsites.ai/design/car-configurator)) remain the quality bar for atmosphere, typography, camera and state-driven interaction.

The sky photograph is Pexels #11234523 by Aleksandr Gorlov, used under the Pexels license. Petal sprites, the night star tile and the CSS moon are generated in code; no reference imagery, brand names, copy or media are included. Fonts are open-source (SIL Open Font License).
