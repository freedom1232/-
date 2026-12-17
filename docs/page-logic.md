# Page logic — Design Draft 01

## 1. Routes

| Route | Screen | Purpose | Current state |
|---|---|---|---|
| `#/` | Petal Ring hero + Data Descent | Brand, promise, the descent into the evidence, entry to the configurator | Implemented (Hero 02 + Data Descent) |
| `#/configure` | Skills Configurator | Configure a four-step request, source and enter the workbench | Implemented with the local deterministic engine over the bundled sample or an uploaded CSV |
| `#/workbench` | Insight workbench | Read the findings, inspect evidence, adopt | Implemented with local computation over the sample or upload |
| `#/report` | Report | Turn adopted findings into an editable paper | Implemented with local computation over the sample or upload |
| `#/about` | About | Maker, work, contact, résumé | Implemented |

The app uses hash routing so the single HTML file works from `file://`. A route change scrolls to the top and updates the document title. Unknown routes fall back to the hero.

The whole app is wrapped in a shared daylight shell: `Daylight.tsx` renders a fixed layer with the real sky photograph, sunwash, mist, the sky clock and a reduced-density procedural petal field. Route wrappers sit above it. Workbench, Report and About use transparent page backgrounds and let the shell show through. The Hero now does the same: it is transparent over the shared sky, with its own `hero-sky` image kept only as a hidden loader preload and its local sunwash/mist retained as foreground atmosphere. Data Descent draws on a transparent stage so the shared shell is its background too.

On every route the shell also moves from **day to night with the page scroll**. `Daylight` measures the page's scroll range and writes unitless `--sky-night`, `--sky-text-night`, `--sky-ambient` and clock custom properties. The night layer, generated star tile, moon and ambient-petal fade are CSS-driven from that progress; the page itself is never darkened as a blanket filter. On Home the clock starts at the top of the Hero; the other routes use their full scroll range. The visible sky therefore starts at daylight everywhere and ends at night. The shared ambient petal field stays hidden while the Hero still covers the sky, then fades in as the Hero scrolls away; that preserves the Hero's own 240/120-petal cover. Content surfaces stay lit so the atmosphere can change without sacrificing legibility: the Workbench sheet, Report paper and Data Descent's night copy card remain cream/glass, and About interpolates its ink content tokens to cream over a short window late in the scroll.

The sky's scroll clock uses the viewport centre as its origin. The sun travels clockwise from the 2 o'clock position to the 5 o'clock position, scaling up slightly with the dusk and fading out as it arrives. A dusk wash peaks around the middle of the progress. The moon rises clockwise from 8 o'clock to 9 o'clock, fading in during the dusk. The middle cloud bank pans left/up and zooms slightly through the same progress. These positions and intensities are written as CSS custom properties (`--sun-*`, `--moon-*`, `--sky-dusk`, `--sky-cloud-*`, `--sky-stars`) on one requestAnimationFrame per scroll frame. The Hero's local sunwash/mist and its petal field sit over this shared clock; the Hero's own sky image no longer covers it.

## 2. Hero

The Hero is the cover of the narrative. Below it, the same homepage continues into Data Descent (section 3). The Hero's primary CTA is now the narrative gate: it scrolls to `#descent` instead of opening `#/workbench`, and the Hero navigation no longer carries a direct Workbench link. The configurator is reached later through the Data Descent final CTA, and its Finish state opens the workbench. The Hero sits over the shared fixed sky; its own petal field and local sunwash/mist remain in front, so the sun/moon/dusk clock is visible from the very top and continues into Data Descent.

### 2.1 State sequence

1. **Loading** — the light sky loader with the three-dot mark is shown while the shared sky photo is confirmed loaded (via the Hero's hidden preload image) and the Canvas petal field initialises. Minimum display: about 0.8 s.
2. **Leaving** — the loader fades over 0.95 s.
3. **Entered** — the text and navigation rise out of a short blur/fade. The loader is then removed from the DOM.
4. **Ready / interactive** — the petal ring floats, strays fall, the pointer pushes and brightens nearby petals, and the down-arrow scroll cue can be used.

The UI is deliberately hidden until the loader has left. The sky and the petal field are already behind the loader, so the transition feels like opening a cover rather than waiting for a spinner. The petal field is built from a seeded generator (240 petals on desktop, 120 on mobile; most of them in an annulus around the central reading field, with about 10% strays).

### 2.2 Interactions

- **Move / hover:** pointer position is smoothed. Petals within roughly 180 px are pushed out gently and brightened; the effect is local and decays.
- **Hover or focus the arrow CTA:** `dispersing` becomes true. Each petal receives an outward radial scatter plus a small tangential swirl and extra spin; the CTA turns gold. Leaving eases the ring back into place. The down arrow has a gentle idle nudge to make the scroll action visible.
- **Click / Enter the arrow:** scrolls to the top of Data Descent (`#descent`). It does not navigate away from the homepage. Focus stays on the button so keyboard users keep their place in the tab order; reduced motion uses an instant jump.
- **Navigation:** the Hero top bar carries About and the language switch, not Workbench. The Data Descent header carries Workbench, About and the language switch after the Hero.
- **Language switch:** toggles every piece of copy, including the hero headline and CTA, without reinitialising the scene.
- **Reduced motion:** the canvas renders one static frame of the ring; orbit, bob, flutter, falling strays, pointer wind and scatter are suppressed. The loader dots and content transitions are also suppressed.
- **No Canvas 2D:** the hero still shows the real sky photo and full content; the petal layer is omitted and the loader is dismissed.

### 2.3 Accessibility

The sky image and petal canvas are `aria-hidden`. The semantic page contains the h1, navigation, honest prototype label, about link and CTA. The CTA is a native button with an explicit down-arrow accessible name, so it is keyboard reachable and activatable; its click handler scrolls to the next chapter rather than changing route. The language switch is a pair of pressed-state buttons.

## 3. Data Descent

### 3.1 Purpose

Data Descent turns the product's argument into a journey. It answers the question behind the report: if every conclusion has a receipt, what is that receipt made of? The homepage scrolls down through the table itself: rows, window, driver, exception, receipt. The copy says "the number is the last thing"; the scene shows the layers that must exist before a number can be stated.

The section is not a second dashboard. It is the bridge between the daylight promise of the Hero and the cream ledger sheet of the workbench. It uses the shared petal field, ink, cream and gold in the same way the rest of the site does, and it establishes the visual grammar that the Skills Configurator then picks up. As the section scrolls, the shared background moves from day to night; the copy moves onto a cream glass card and the header and chapter rail become light glass so the ink type stays readable. The data ring and its cream lens remain lit.

### 3.2 Structure

- The route `#/` renders `Home`, which contains the Hero followed by Data Descent. The semantic `<main id="main-content">` is now owned by `Home`; the Hero's content wrapper is a `div`.
- Data Descent is one section whose height is **700svh**, with one `position: sticky` stage of **100svh**. The last six screens of scroll map linearly to six chapters. Native scrolling is used; there is no wheel capture, snap or scroll-jacking.
- The six chapters are:
  1. **Surface** — the setup, 768 rows / 12 weeks / 10 fields.
  2. **Rows** — 768 data marks arranged as 12 rows of 64.
  3. **Window** — 12 weekly read-rate bars; the latest four weeks are highlighted in ice.
  4. **Driver** — four content-type bars; video's share of the decline is in signal lime.
  5. **Exception** — the twelve-week anomaly series, with 23 November marked in ember against a dashed median ring.
  6. **Receipt** — five insight-colour arcs resolve into a final ring, followed by the configurator CTA.
- Chapter copy, accent and rail highlight update from scroll progress. The current copy enters with a short fade/rise. The scene pattern crossfades into the next chapter during the final 18% of the current chapter, so the next ring is already formed when the text changes.
- A wide-screen rail on the right marks all six chapters and jumps to any one on click. It is a labelled list at ≥1400px, a compact tick rail at 900–1399px, and hidden below 900px.
- At the end, the circle-arrow CTA opens the Skills Configurator. The header carries Workbench, About and the language switch; the brand returns to the top of the homepage.
- The header background fades from transparent to light glass as night arrives. The chapter rail is a light glass strip in both day and night states.

### 3.3 Scene

- The scene is **Canvas 2D**, drawn by `DataDescentScene.tsx` on a transparent canvas. There is no WebGL and no new asset. The shared daylight shell supplies the sky and petals behind the stage.
- The shared shell darkens to night behind the transparent stage. The scene's ink tunnel and marks stay on the lit cream lens, while the ambient petals fade to near zero and the star tile and moon become visible. The sun moves clockwise from 2 o'clock toward 5 across the right side of the stage; dusk peaks mid-scroll; the cloud bank shifts; the moon rises from 8 to 9. The broad day-time cream veil fades out and a smaller cream glass card fades in behind the active copy.
- The scene adds an ink tunnel: 22 perspective rings, 36 faint radial filaments and 150 gold dust points, moving with scroll and a slow ambient time value. A soft cream lens sits behind the instrument to keep it legible over the sky and petals.
- The foreground is a circular instrument built from the actual fixed sample values:
  - 768 points for rows;
  - normalized weekly `read_rate` values for Window;
  - `by_content[*].share_of_change` for Driver;
  - `anomaly.weekly` rates and the median for Exception;
  - five insight colours for Receipt.
- The instrument is placed on the right at ≥900px and in the upper centre below 900px. The overlay keeps a left (wide) or bottom (narrow) reading field.
- The ring skeleton, tick marks and soft aura are constant across chapters; the data marks change. The chapter accent uses the light-theme gold / ink / ice / signal / ember values for the aura, label and data marks and is applied through CSS custom properties as well as Canvas.
- The animation loop is created only when the section intersects the viewport and is removed when it leaves. The Hero petal loop likewise skips drawing when the Hero is off-screen.
- With `prefers-reduced-motion: reduce`, the scene draws one static frame and only redraws on scroll or resize. The Hero's reduced-motion state is unchanged.
- With no Canvas 2D context, the page keeps the stage, chapter copy, rail and CTA; the scene layer is empty.

### 3.4 Accessibility and state

- Scroll progress is clamped to 0–1 and drives the chapter index; the copy for the active chapter is a polite live region with an atomic update.
- A screen-reader-only ordered list repeats all six chapter titles, bodies and metric lines.
- The rail buttons expose `aria-current="step"` for the active chapter and an accessible chapter label.
- The header nav is labelled "Section navigation" / "下潜导航", distinct from the Hero's primary navigation.
- The section label is "Data descent" / "数据下潜". The canvas itself is decorative and `aria-hidden`.
- “Scroll to descend” advances to the Rows chapter. Brand returns to the top; rail buttons use smooth scroll and progressive enhancement. Under reduced motion, both use instant scroll.

### 3.5 Open points for the next pass

- Chapter copy and data marks are implemented; the section has not yet been through a dedicated review round.
- The sky clock (sun 2 → 5, moon 8 → 9, dusk, cloud drift), including the point where the copy moves from the broad veil to the glass card, is part of the first-pass review.

## 4. Skills Configurator

### 4.1 Purpose

The configurator is the request layer between the Data Descent story and the working ledger. It makes the intended product behaviour explicit: before the analyst runs, the person chooses **which table to use, what window to compare, which Skills to run, how much evidence travels, and what kind of report to produce**. It borrows Autoforge's four-step state model and transition grammar without copying its object or content.

In this draft it is a full-viewport route, `#/configure`, reached from the final Data Descent CTA. The topbar keeps the brand, a source-aware **Local engine · fixed sample / uploaded CSV** label, the About link and the language switch. It deliberately has no Workbench link; Enter workbench is the way through. The Workbench topbar now carries a Configure link back to this route. The route uses the shared daylight shell.

### 4.2 Steps and state

- **Data source (inside Window)** — the current table is named above the options, with **Upload CSV** (or **Replace CSV**) and **Use sample**. The import dialog handles file selection, schema inference, field remapping and validation without leaving the browser.
- **Window** — `Recent 4 vs prior 4`, `Recent 6 vs prior 6`, `Recent 2 vs prior 2`. Updating the choice changes the row count and coverage KPI. The options are generated from the table's week count: 4–7 weeks exposes only Recent 2 vs prior 2; 8–11 weeks exposes that plus Recent 4 vs prior 4; 12+ weeks exposes all three. For the 12-week sample the counts are 512 / 768 / 256 rows across 8 / 12 / 4 weeks. The wide option compares the latest twelve weeks when a table is longer.
- **Skills** — Trend, Driver, Anomaly, Structure and Efficiency. These are five checkboxes, all selected by default; at least one skill must remain selected, otherwise the Next/Enter workbench action is disabled and a short warning appears.
- **Evidence** — Full evidence, Headline evidence, Caveats first. The live KPI is three evidence points per active skill, one for Headline, and three for Caveats first.
- **Report** — Decision memo, Working brief, Full report. The KPI displays the selected report format.

The top segmented control and the Next action change steps. Selecting an option updates the KPI immediately; the central artifact reacts in the same frame. The default configuration is the current review: recent 4 vs prior 4, all five Skills, full evidence, full report. The final button reads **Enter workbench**, applies the request and the current dataset, and opens `#/workbench`. For an uploaded table, Finish writes the saved session before opening the workbench. If an uploaded table cannot support the current Window, the state falls back to the first available option (review when possible, otherwise latest).

**Data import.** The import dialog is a centered cream sheet over a blurred scrim, with its own scroll body and a fixed footer. It accepts CSV/TSV/TXT with comma, semicolon, tab or pipe delimiters, up to 4 MB, 20,000 data rows and 104 weeks. It decodes UTF-8 with a GB18030 fallback. The first row is the header. Date values accept `YYYY-MM-DD` plus slash, dot and `YYYY年M月D日` variants (optional time), and are grouped into Monday–Sunday weeks; at least four weeks are required. Required fields are date, content type, channel, impressions, reads, leads and spend. Topic, engagements and new follows are optional; missing optional fields default to uncategorized/zero and hide the engagement formula in the Workbench. Headers are matched using Chinese/English aliases; each field can be corrected with a select. Validation reports missing required mappings, duplicate columns, empty required text, unreadable dates or non-negative numbers, too few/many weeks, too many content types (8), channels (8) or topics (50), and files over the row limit. Extra columns are ignored. The dialog offers the bundled sample download; the file dialog and mapping are canceled by Close, Escape or a click on the scrim. Nothing is sent to a server.

**Local state.** An uploaded dataset lives in Configurator state until Finish, then in the App state for Workbench and Report and in this browser's IndexedDB. A reload restores that upload, the applied request and the adopted subset. Choose **Use sample** and then Finish to delete the saved upload; sample-only sessions are not stored and return to the default review on reload. Report title/standfirst edits are not persisted. The topbar chip, data-source row, dataset title/tags, Workbench chip and note, Report source/method and prototype line all follow the source. Known content/channel labels are mapped in both directions for bilingual display; unknown labels pass through as supplied.

Radio options use native radio-group arrow-key selection; checkboxes are tab/space toggles. The planned wheel/touch option cycling from the reference was **not** implemented: it would capture native scrolling and conflict with the site's no-scroll-jacking rule. Step changes happen only through the segmented control and Next. The configurator fits one 1440×900 screen; at 980px and below it reflows and scrolls normally.

### 4.3 Evidence artifact

- The center of the stage is a Three.js scene rendered on a transparent canvas inside a cream circular window. It is the only WebGL scene in the current site. No reference imagery, video or new image asset is loaded.
- For the bundled sample, 768 marks are arranged in twelve latitude rings. Uploaded tables use one ring per available week, scale the mark density to the number of rows (with a minimum visual density and a cap), and add one tick per week. Gold marks/ticks belong to the selected window; quiet blue-grey marks do not.
- Five colour-coded orbit nodes represent the Skills; selected skills grow and take their analysis colour, unselected skills shrink and desaturate.
- Three nested `Evidence` shells and the top-level core use a low-opacity wireframe. Headline evidence shows one shell, Full evidence shows three, and Caveats first tints the outer shell ember.
- A stack of cream report sheets appears at the Report step; the Decision memo shows one, Working brief two, Full report three. The sheets carry a small generated page texture, not chart data.
- The camera pushes, tilts and zooms between steps; there is a slow rotation and pulse feedback on change, plus a clipped circular reveal on step change. The final Report step lifts a cream request panel containing the four current choices and the local-computation note.
- The WebGL renderer is capped at pixel ratio 2. The scene skips updates and rendering while it is off-screen or the tab is hidden, and it is fully disposed on route unmount. If WebGL cannot initialize, the rail and copy remain and a static CSS fallback occupies the stage. Under `prefers-reduced-motion`, the artifact snaps to a static state, auto-rotation and camera interpolation stop, and CSS step/finish animations are disabled.

### 4.4 Accessibility and boundary

- The canvas is `aria-hidden`; the step title, option groups, descriptions and KPI carry the meaning. Option groups are fieldsets with legends, radio and checkbox inputs are native controls, and the selected state is represented by both the input and a visible mark.
- Step tabs expose `aria-current="step"`; a screen-reader status line announces the current step and title when it changes. The KPI column is a polite live region.
- The import dialog is a labelled `role="dialog"` with `aria-modal="true"`, an explicit close button, Escape/scrim dismissal, focus entry, a focus trap and focus restoration. File selection has a keyboard button; mapping selects have labels and required state; validation is announced in an alert region; the dialog body scrolls independently with the footer kept visible.
- The configurator is the request surface for the local engine. Finish applies Window, Skills, Evidence and Report state plus the current dataset to the Workbench and Report. The boundary is local handling and schema support: uploaded tables and their applied request are stored locally in IndexedDB and restored on reload; only the ten known fields are mapped.
- Owner visual review of the configurator, especially the Three.js artifact's density, the node visibility, the finish-panel overlap and the new import dialog, is still pending.

### 4.5 Deterministic engine and delivery

- `src/lib/dataset.ts` parses either the bundled `content-growth-weekly.csv` or a local upload. It sniffs the delimiter, infers the header mapping through aliases, validates dates/numbers/weeks/category limits, groups rows into Monday–Sunday weeks and records the file name, columns, field count, dimensions, measures and optional-field presence.
- `src/lib/analysis.ts` takes the resulting dataset. It builds weekly totals, the two comparison periods, deltas, content/channel/topic lead groups, weekly KPI series and an anomaly scan over every available week. The Anomaly skill reports its own median independent of the comparison window; the Workbench and Report method notes state the full-history baseline.
- The Window choice is a real comparison. For the sample it is recent 4 vs prior 4 (weeks 9–12 vs 5–8, 512 rows), recent 6 vs prior 6 (weeks 7–12 vs 1–6, 768 rows) or recent 2 vs prior 2 (weeks 11–12 vs 9–10, 256 rows). For uploads the options are generated from available weeks (4–7/8–11/12+ weeks) and the wide option compares the latest twelve weeks; rows compared count the actual rows in the selected weeks.
- The engine generates KPI values and deltas, chart data, the five Skill findings and report copy in English and Chinese. For non-canonical requests, the Workbench synthesis is composed from the active finding clauses; the Workbench report preview and Report title/standfirst are composed from the adopted subset. Both use up to three sentences — performance (trend/driver), mix (structure/anomaly) and cost (efficiency) — rather than joining finding titles. Only the bundled sample's default 4-week review with all five Skills keeps the authored review copy from the earlier visual review. Uploads, alternate windows and skill subsets use these generated templates.
- Generated actions are computed from the current rows, not generic sample language. Trend ranks content × channel read-through movers (with a materiality floor and a 0.75 pp threshold), names the worst/best mover and its before → after rate, or—when the overall rate is flat—names the up/down offsetting pair. If no material segment explains the headline move, it says so and points to mix. Driver locates the largest channel contributor within the driver content and gives its share of that content's net lead change. Anomaly adds the gap to its median. Structure names the growing channel (or the best-preserved channel by relative change when none grew), quantifies its lead gain against the total-lead move and sets a cost-per-lead cap on growth. Efficiency names the costliest active content × channel segment (at least 1% of recent leads, falling back to a lead-bearing segment when none clears that floor), its cost per lead and spend share.
- Generated action/caveat copy references the current table rather than sample-only labels: topic guidance appears only when a topic column exists, and the driver/structure/efficiency caveats name the actual content label or source (uploaded table vs sample). The canonical sample review still uses its authored actions and caveats.
- The App stores the current `AnalysisRequest` (window, Skills, evidence mode, report mode) and the current `Dataset`, computes the analysis once, and passes both results to the Workbench and Report. Selecting a different Window changes KPI values, chart data, comparison copy and report title. Selecting fewer Skills reduces the active findings and Skills list. Evidence modes trim or reorder evidence; report modes control charts, closing and method notes. The Workbench/Configurator chips, dataset card, Report source and method switch with the source.
- Limits: 4 MB, 20,000 rows, 104 weeks, at least 4 weeks; 8 content types, 8 channels and 50 topics; only the ten known fields can be mapped; extra columns are ignored. Uploaded sessions are stored only in this browser's IndexedDB; there is no server-side storage, cross-device sync, schema import beyond the known model or multi-file join.
- Data Descent remains a fixed-sample narrative scene. The request and an uploaded table change the Workbench, Report and generated copy, not the homepage chapter.

### 4.6 Local session persistence

- `src/lib/persistence.ts` owns IndexedDB database `corollary-design-draft` (version 1), with one `session` object store and the fixed `current` key. A saved session is schema version 1: the normalized uploaded `Dataset`, the applied `AnalysisRequest` and the adopted `InsightType[]`.
- `src/main.tsx` awaits `loadSavedSession()` before React renders, so a reload starts with the restored dataset/request instead of flashing the sample. The loader validates the version, dataset shape, request modes/Skills and adopted IDs; an invalid session is discarded. The App resolves the saved Window against the dataset's weeks and filters the adopted subset to the active Skills.
- Finish awaits the IndexedDB write (or deletion) before navigating to the Workbench. After an upload is active, adoption changes write the updated subset again through an effect. Only uploaded sessions are stored. Finish with sample data calls `clearSavedSession()`; the sample-only configuration is not written and reloading returns to the default review.
- The Workbench upload note, the import dialog and the configurator finish note explain local storage and removal through **Use sample**. Report title/standfirst edits remain component-local and are not part of the saved session. Clearing site data in the browser also removes it.

**Hosting.** The public build is served as an assets-only Cloudflare Worker at https://corollary.mingxi-corollary.workers.dev/. It serves the built HTML from `dist/` and has no Worker script or visitor data store; analysis, IndexedDB sessions and exports stay in the visitor's browser. `wrangler.jsonc` holds the Worker name (`corollary`), compatibility date and static-assets directory. `pnpm run deploy:cloudflare` typechecks, builds and deploys; `pnpm run check:live` runs the HTTPS smoke check over the hero, Workbench and Report.

## 5. Workbench

### 5.1 Purpose

The workbench is the product's judgment surface. It should answer:

- What changed?
- What is the evidence?
- How strong is it?
- What is the caveat?
- Which findings do I want to stand behind?

### 5.2 Content and side panels

The Workbench sits on a near-opaque cream ledger sheet inset from the sky (28 px margins on desktop; 97% paper fill). The top bar is light glass and carries the new Configure link; the page behind it is the shared daylight shell, which moves to night as the Workbench scrolls. The left context rail, main evidence column and right report/method rail keep their layout inside the sheet.

**Left context rail**

- dataset title and meta: the sample is 12 weeks, 768 rows, 2026.09.21 — 2026.12.13; an upload is titled "Uploaded table" with its row/week count, range and file name;
- source tags: "Synthetic sample / Fixed for draft" or "Uploaded CSV / Local file";
- Agent plan (read table → understand schema → run skills → draft report), shown as completed steps with current row/field counts, dimensions/measures, Skill count and window;
- the active Skills, colour-coded by insight type, taken from the current request;
- a local-only statement.

**Main evidence column**

- the selected comparison window and synthesis (the default four-week review uses the original authored synthesis; generated requests use the active-finding paragraph);
- four KPIs: impressions, reads, leads, cost per lead, each with period delta and sparkline;
- the active evidence-backed findings (five by default):
  1. Trend: read-through is slipping while impressions hold.
  2. Driver: video accounts for 67% of the lead decline.
  3. Anomaly: video × recommendation dropped to 14.6% in the week of 23 November.
  4. Structure: search is the only channel that grew.
  5. Efficiency: cost per lead rose 19.4%.
- each finding can be adopted or un-adopted; the button state uses `aria-pressed`.
- Evidence mode controls whether one or three evidence rows appear and whether the caveat moves before the evidence.

**Right rail**

- report preview card (cream paper) showing the report copy rebuilt from the adopted subset, with counts and entry link;
- method: read-through and cost-per-lead formulas; engagement rate only when an engagements column was mapped;
- the current comparison window, the full-history anomaly baseline and the local-processing note.

### 5.3 State rules

- Initial set: all five findings adopted in the default request. When a configurator request finishes, findings from the selected Skills become the active set; skills that were already in the previous request keep their adopted state, and newly selected skills start adopted.
- Clicking an Adopt button updates the set immediately, the count in the header, the report card and the "adopted" count in the findings heading.
- Route to Report is always available in the header if the user is on a narrow screen. On desktop the report card is also a link.
- The Skills list is a status record of the active request; the Configurator is the control surface for changing the active set. There is no second filter in the Workbench.
- The Window, Evidence and Report modes drive the KPI/chart/copy presentation; adopting or un-adopting an insight rebuilds the report preview and the report's framing for the new subset. A Workbench Configure link returns to the configurator; the Configurator's Enter workbench is the only path that applies a new request.
- The current dataset can be the bundled sample or a local upload. An uploaded session remains available after reload through the browser's IndexedDB; Use sample + Finish removes the saved upload. The second rail and toggle states are clickable because they are real product actions, not decorative.

### 5.4 Evidence object

Every finding in the final product should carry a typed object with at least:

- id and type;
- plain-language title and summary;
- evidence rows with labels and values;
- strength;
- caveat;
- action;
- chart payload;
- data range and sample size;
- derived metric definitions.

That object is what the report composes from. The default authored insight objects live in `src/lib/sample.ts`; `src/lib/analysis.ts` computes the current KPI, group, chart and report payloads and generates insights for uploads, other windows and subsets.

## 6. Report

### 6.1 Composition

The report page is transparent over the shared sky; the report itself is a paper card, and the toolbar is a slim glass strip above it. The sky can move to night behind the paper while the paper stays lit. The report is generated from the current adopted findings, active request and current dataset. Only adopted findings appear. Titles and standfirst are generated for the chosen window/skills (and from the upload itself) and then rebuilt from the adopted subset, matching the Workbench report preview; the Workbench lede remains the synthesis of the active findings. Both framing fields remain editable. Evidence, caveats and source stay visible, while the method note is included only in the full report. The next-checks list uses each finding's generated action, so the numbers and segment names move with the current window and table. The toolbar still shows adopted count over the active finding total. The "AI draft" status changes to "Edited by you" once the title or summary differs from the generated version.

**Report modes.** Decision memo removes charts, the closing quote and the method note, and shows findings with evidence and next checks. Working brief keeps charts, the closing quote and source but removes the method note. Full report keeps every block. The masthead names the window and, for memo/brief, the report mode. Evidence mode continues to control the number and order of evidence rows/caveats.

### 6.2 Actions

- **Edit / Done:** toggles the title and standfirst between reading typography and editable textarea controls.
- **Export .md:** downloads a Markdown version with title, summary, finding sections, evidence, next checks, source and, in full mode, the method note. Evidence rows follow the current evidence mode.
- **Print:** invokes the browser print dialog. Print CSS hides navigation/actions, switches the page to white, and keeps each finding together where possible.

### 6.3 Empty state

If all findings are un-adopted, the report shows an explicit empty state ("No findings adopted yet") and a link back to the workbench. It does not render a misleading empty paper.

### 6.4 Fixed-sample disclosure

The report footer states that this is a design draft and not a production analysis; its prototype line says fixed sample or uploaded CSV. The method and source lines name the bundled sample or the uploaded file, and the method states that figures are computed locally in the browser. The in-app "AI draft" label refers to the reusable narrative layer, not to a live model call.

## 7. About

- The About page is open-air: a sticky light-glass top bar over the shared sky, with the large headline, stats and project content directly on the sky. The lower sections are long-form text, so this open reading surface is a specific point to review. As the page scrolls to night, the main content's ink tokens switch to cream over a short late-scroll window; the top bar stays light glass. A dark night veil and soft text shadow fade in behind the content with that switch so the sun and moon can pass behind the copy without erasing it. The moon is dimmed by this veil at full night but remains readable as a pale disc; this is the deliberate trade-off for keeping long-form copy legible on the open sky.
- Maker statement: engineer → product; research and build are both part of the practice.
- Selected work: the two projects from the supplied résumé, with dates and outcomes.
- Education, toolkit, location/availability.
- Primary links: email, GitHub, and a downloadable résumé embedded into the page.
- The public page does not show the phone number; the downloadable résumé does.

## 8. Bilingual logic

- Initial language is taken from `navigator.language` (Chinese if it begins with `zh`), with a manual toggle persisted to localStorage.
- `<html lang>` is updated, which also switches the Chinese display font rules.
- All interface labels, insights, report content, chart titles/ARIA labels and About content have both languages.
- Known content and channel labels are localized in both directions for display. Uploaded labels that match those known labels translate; unknown uploaded labels pass through as supplied. The interface, generated findings and report copy are bilingual; user-supplied field names are not machine-translated.

## 9. Responsive rules

The Hero field switches to its 120-petal mobile composition below 620 px and keeps the ring sized to the short edge. The title scale, kicker, CTA and footer follow the same 900 / 620 / 380 breakpoints as the previous Hero; the nav links collapse into the brand and language switch while the CTA stays.

Data Descent uses its own 900-px layout switch: the chapter copy moves from the left column to a bottom band, the instrument moves from the right to the upper centre, and the chapter rail is hidden. Between 900 and 1399 px the rail keeps its tick marks but loses its labels; at 1400 px and above it is a labelled list. The 620-px rules also collapse the section-nav links, keeping the brand and language switch.

The Workbench ledger sheet keeps 28 px sky margins; its inner padding compresses at the compact breakpoints. The Report paper is already fluid within its 1080 px stage. Shared light glass headers use the same 70 px height on Workbench, Report and About. The Skills Configurator fits one desktop screen, drops to two columns with the KPI below at 980 px, and becomes one column at 700 px; the four-step strip stays in four columns down to 390 px. The data-source row wraps at 700 px. The import dialog is up to 980 px wide, puts the field mapping in two columns on desktop and one column below 720 px, and keeps its footer visible while the body scrolls; at 390 px the panel is 366 px wide with no horizontal overflow.

| Width | Workbench |
|---|---|
| ≥ 1281 px | 3 columns: context, evidence, report/method |
| 1121–1280 px | 3 columns with tighter rails |
| ≤ 1120 px | context + evidence; right rail removed; report remains reachable in the top bar |
| ≤ 860 px | single column; context rail hidden; Agent/Skills detail removed from the main viewing surface; dataset meta moved above the lead |
| ≤ 720 px | KPI grid becomes 2 × 2; insight body becomes one column; evidence becomes stacked rows |
| ≤ 620 px | compact top bar, smaller display type, hero nav links hidden (CTA remains) |

The report becomes a single-column paper and the About page stacks below 760 px.

## 10. Planned routes and flows (next rounds)

1. **Full homepage:** current hero → Data Descent; next add thesis/positioning, trust/evidence model, case notes, research/evaluation and an About/footer.
2. **Workbench engine:** local CSV upload, schema inference, field remapping and analysis are implemented for the known ten-field model, and upload sessions are persisted locally in IndexedDB. Still open: Q&A, agent plan re-run, server-side data rooms, cross-device sync, and broader schema or multi-file support.
3. **Report builder:** adopt/reorder, edit any narrative block, choose report mode, persistent local draft (the uploaded session persists; report title/standfirst edits still need a saved draft).
4. **Case/PRD:** research protocol, evaluation benchmark, product metrics, competitive scan.

These are not silently implied to exist in this build; the design notes and README list them as next.
