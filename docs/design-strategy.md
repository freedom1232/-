# Design strategy — Design Draft 01

## 1. What this is

**Product:** 明析 / COROLLARY — an evidence-first AI analyst. It takes a structured table and turns it into findings with visible evidence, then into a report a person can defend.

**Site:** a bilingual portfolio/homepage that does two jobs at once:

1. **Narrative:** makes the product idea, the design choices and the maker legible.
2. **Prototype:** lets a visitor actually use the core interaction — read an insight, check its evidence, adopt it, open the report.

The site itself is the portfolio piece. It is not a marketing page wrapped around a separate demo.

**The three things the work should prove:**

1. A concrete idea can be turned into a working, tactile product with AI-assisted building.
2. The AI product's value is not only generation; it is **trust, control and human judgment**.
3. The work is grounded in research, evaluation and explicit metrics, not decoration.

## 2. Why the visuals look like this

The references supplied for the project are motion-led, object-led and atmospheric. Their common language is:

- a world with a single strong light source;
- enormous display typography and very little interface chrome;
- a field of small luminous elements that reacts to the pointer;
- product states that change through deliberate transitions, not generic fades;
- a strong accent over a controlled ground.

The approved Hero takes that language into daylight. The owner moved the opening from a night point-cloud garden to a **real blue sky with a loose ring of falling petals**, and asked for more petals, clustered in a rough circle. The owner then asked for the whole site to share one visual world, leaning all the way toward that bright sky. The earlier night-tool / paper contrast has been retired.

The whole site now lives under the same sky. A fixed real-sky layer with a lighter petal drift sits behind every route; light glass top bars, ink-on-cream surfaces and print-safe data colours carry the reading. That sky also follows the page down: as any route scrolls, the shared environment moves from daylight through dusk to a moon-and-star night, while ambient petals thin out and content surfaces stay lit. The sun arcs clockwise from the 2 o'clock position to the 5 o'clock position and disappears; the moon rises clockwise from 8 o'clock to 9; a warm dusk peaks in the middle of the transition; the middle cloud bank drifts. The Hero now sits over this same fixed sky: its own 240-petal canvas and local sunwash/mist remain in front, while its separate sky image is only a hidden loader preload. The clock therefore starts visibly at the top of the Hero and continues into Data Descent. The homepage extends the arc downward into **Data Descent**, a pinned fall from the table to the receipt. The Hero's down-arrow action is the gate into that journey rather than a direct workbench shortcut. The same promise is made by the Hero ("every conclusion has a receipt") and shown by the descent (here is the table, the window, the driver, the exception and the receipt). The hero's petal ring becomes a data instrument, so the world stays the same while the argument changes.

The earlier three cases remain the quality bar: [Yacht Charter](https://motionsites.ai/design/yacht-charter), [Deepfrost](https://motionsites.ai/design/cabin-tour), [Autoforge](https://motionsites.ai/design/car-configurator).

The available cases are the mechanics references:

| Reference | What it gives this project | Where it appears |
|---|---|---|
| [Lilac Arbor / fernhollow](https://motionsites.ai/design/fernhollow) | The original point-cloud canopy, drifting petals, a cursor that disturbs and brightens the field, a CTA hover that bursts the scene into lights; also the petal-density reference the owner supplied for the ring | **Hero interaction language — adapted** |
| [Alpine Tower Ride](https://motionsites.ai/design/alpine-tower-ride) | A fixed stage, scroll mapped to a timeline, chaptered scenes, counters and labels, a closing light trace | **Data Descent — adapted and implemented** |
| [Autoforge / car-configurator](https://motionsites.ai/design/car-configurator) | A four-step configurator, circular reveals, zoom and wipe transitions, a queued request model | **Skills Configurator — implemented and wired to a local engine** |

These are references for interaction and feeling, not for content to copy. The current Hero is a daylight reinterpretation: real sky photography and a scene-specific petal ring replace the reference's night canopy. No reference brand, asset, copy or image is used.

## 3. The idea: a petal ring around the promise

The Hero opens on a **real blue sky**. A field of pale pink, blush, white, cream and lilac petals gathers into a loose circular wreath around the central reading field; the middle stays quiet for the headline. A small number of petals fall through the ring, the whole field flutters and turns slowly, and the pointer pushes and brightens it. On hover/focus of the arrow the field scatters outward; when the pointer leaves, it returns. The arrow itself is a scroll cue with a downward nudge, not a route link.

The metaphor does two things:

- **It makes the product feel alive without becoming a dashboard.** The petals are individually legible, soft and in motion; they suggest data points in the air rather than a decorative background.
- **It gives the product a single memorable world.** The blue sky and petal ring are the source environment; the workbench is a cream ledger sheet resting on it; the report is a paper held in the same light; the About page is open air, with a dark night veil under its cream copy. The narrative travels from airy, distributed evidence to a bounded, legible document without leaving the weather.

The headline is the product promise:

> **Every conclusion has a receipt.**
> 每个结论，都有据可查。

“Receipt” is used in two senses: proof and accounting. The report keeps the receipt; the interface makes it visible.

### 3.1 From the petal ring to the data ring

Data Descent makes the receipt literal by descending through its layers. It begins in daylight and moves into night as the page descends: 768 data marks, a four-week window, a driver, an exception, a receipt, drawn in ink and dark print-safe colours over the shared sky and a cream lens. The sun travels clockwise from 2 o'clock to 5, the moon rises from 8 to 9, dusk and cloud drift pass through, and the copy moves onto a light glass card late in the descent so the reading stays clear while the world darkens. The same circular composition survives the change of frame. The petal wreath becomes an instrument ring; the gold, ink, ice, signal and ember colours of the findings become chapter accents. The motion is supplied by scroll, depth and the ring's data marks, not by generic card reveals.

The section is deliberately long and cinematic. It is the one place on the site where the interaction is primarily a story rather than a tool. The Skills Configurator then makes the request explicit before the workbench returns to a restrained, dense evidence surface.

## 4. Design principles

### 4.1 Show the work before the conclusion

Every insight carries:

- the change,
- the evidence values,
- the strength of the evidence,
- a boundary or caveat,
- a suggested next check.

The numbers are presented as readings from the table, not as authority from a model.

### 4.2 Make the human the last mile

The system drafts; the person adopts. Every finding can be taken in or left out of the report. The report's title and summary can be rewritten, and the status changes from "AI draft" to "Edited by you". The intended final build keeps evidence and numbers locked while the narrative remains editable.

### 4.3 Separate the instrument from the interpretation

The identity deliberately uses two voices:

- **Instrument:** Antonio for compact labels, IBM Plex Mono for telemetry and numbers, the thin rules and structured grids.
- **Interpretation:** Instrument Serif / Noto Serif SC for conclusions, report titles and editorial passages.

The interface (Manrope / Noto Sans SC) sits between them. This makes the system feel like a piece of analysis equipment that also writes well.

### 4.4 Paper is the working material

The Hero and the About page are open sky. The Workbench is a large cream ledger sheet (97% fill) set on that sky; the report is a more formal paper card, held in the same light and lifted with a soft shadow. Paper is what the work is written on, not a separate dark-room material. The Workbench sheet and the report share the same ink, serif and mono voices, so the analysis moves from working notes to a final artifact inside one world. When the shared sky turns to night, the sheets remain lit; About's open-air type changes from ink to cream, with a dark veil and soft shadow behind it, so it can stay directly on the sky while the sun and moon pass behind the copy.

### 4.5 Atmosphere on the surface, restraint in the tool

The Hero can afford a full-sky petal field, a loader, drifting strays and a scatter effect. The shared sky and ambient petals remain behind the tools, but the workbench and report surfaces keep the foreground quiet: the ledger sheet and the report paper are nearly opaque, and motion there is limited to state feedback and the physical feel of a serious instrument. The day-to-night shift belongs to the shared background; the working surfaces do not turn into a second dark theme.

## 5. Visual system

### 5.1 Colour

| Token | Value | Role |
|---|---|---|
| `--ink` | `#eff7fe` | Daylight page ground and sheet fallback |
| `--paper` | `#061d31` | Primary ink on the daylight pages |
| `--signal` | `#566b16` | Positive state, adoption, small CTA accents (light variant) |
| `--gold` | `#8b651b` | Trend, emphasis, the word "receipt" (light variant) |
| `--ember` | `#bf4528` | Negative change and anomaly (light variant) |
| `--ice` | `#355a98` | Structure and counter-signals (light variant) |
| `--lilac` | `#6b4bb4` | Efficiency and secondary marks (light variant) |
| `--rose` | `#b04c70` | Petal and small accent marks |
| Hero ink | `#061d31` | Title, navigation and CTA on the approved sky Hero |
| Hero gold | `#9d6d1f` | Emphasis word in the sky Hero |
| Petal field | blush / cream / lilac / pink / white | Generated sprite palette in the Hero |
| Sky photo | Pexels #11234523 | Real sky background behind every daylight route |
| Night sky | Generated star tile + CSS sun/moon over the sky photo | Scroll-driven night state, with the petal field fading almost out |
| Dusk | Warm radial and linear washes in the shared sky | Peaks mid-scroll between day and night |
| Descent accents | gold, ink, ice, signal, ember | Chapter accents and data marks in Data Descent |

Insight types use one stable colour across tags, dots, charts and report bars:

- Trend → gold
- Driver → signal
- Anomaly → ember
- Structure → ice
- Efficiency → lilac

The report paper keeps the legacy `paper-scope` token set for the paper artifact; the daylight pages use the light global tokens. The dark print-safe colours keep charts legible on both the sky/cream surfaces and the report paper.

### 5.2 Type

| Role | Face |
|---|---|
| Display Latin | Instrument Serif |
| Display Chinese | Noto Serif SC |
| Interface Latin | Manrope |
| Interface Chinese | Noto Sans SC |
| Instrument labels / wordmark | Antonio |
| Data / metadata | IBM Plex Mono |

Latin fonts are bundled through Fontsource. The Chinese fonts are variable-weight subsets generated for the copy in this design draft (595 non-ASCII characters), so the file remains self-contained. Characters from an uploaded table outside the subset fall back to system fonts.

### 5.3 Layout

- Full-bleed viewport hero: a real sky photograph with an overlaid Canvas 2D petal field; the ring is built from the short edge and adapts at 1440/1024/768/390; the field uses 240 petals on desktop and 120 on mobile.
- Daylight shell: a fixed shared sky and ambient petal field behind every route, moving from day through dusk to night with page scroll. The sun moves clockwise from 2 to 5, the moon from 8 to 9, and the cloud bank pans. The page top bars are light glass at 70 px; the Hero keeps its transparent cover nav and sits over the same sky, with its own sunwash/mist and petal field in front.
- Data Descent: a 700svh scroll section with a 100svh sticky stage. Above 900px the chapter copy sits left and the instrument right; below 900px the copy is a bottom band and the instrument moves to the upper centre. The chapter rail is labelled at ≥1400px, tick-only at 900–1399px, hidden below 900px.
- Skills Configurator: a full-viewport route. Three columns above 980px (steps, artifact, live request), a two-column tableau with the KPI beneath it from 701 to 980px, and one column with the artifact below the controls on smaller screens. The desktop composition fits one screen at 1440×900; narrow layouts scroll normally.
- Data import: a cream dialog over a blurred scrim, up to 980 px wide on desktop; field mapping in two columns, one below 720 px; a scrolling body and a fixed footer. The Window step's data-source row names the current table, exposes Upload/Replace and Use sample, and keeps the source visible at a glance.
- Workbench: a cream ledger sheet inset from the sky, then 228 px context rail, flexible evidence column, 300 px report/method rail at 1440 px. The rails become sticky on large screens and disappear below 1120 px / 860 px so the evidence column keeps its reading width.
- Report: 900 px paper within a 1080 px stage, on the sky; facts in a four-column strip; findings in text + chart columns.
- About: open-air editorial sections and a stats strip directly over the sky, with a sticky light-glass top bar.
- Breakpoints: 1280, 1120, 860, 720, 620 px.

### 5.4 Components

- Round down-arrow CTA: the only primary action in the hero, doubling as the scatter trigger and the scroll gate into Data Descent. It is a deep-ink filled circle on the sky, turning gold on hover; a small idle nudge makes the direction legible.
- Petal ring: three depth layers, soft falloff and foreground bokeh; petals are individual sprites with veins and a transparent gradient.
- Daylight backdrop: fixed sky, sunwash, mist, a lighter generated petal field and film grain; shared by all routes.
- Ledger sheet and report paper: light surfaces that carry the working and final artifacts while the sky remains visible around them.
- Data instrument: a persistent ring skeleton with chapter-specific data marks; the ring is built from the same sample values that feed the workbench charts.
- Chapter rail: a quiet vertical index of Surface → Rows → Window → Driver → Exception → Receipt, with the active chapter carrying the chapter accent.
- Night atmosphere: a scroll-progress night gradient, dusk washes, generated stars, a CSS sun that descends from 2 to 5 and a CSS moon that rises from 8 to 9, plus a cloud-bank pan. Petals fade; no page-wide filter is applied, so lit content surfaces keep their intended colour. The Home clock begins at the top of the Hero, which now shares this sky.
- About night veil: a dark backing and soft text shadow fade in behind the open-sky copy at night so the passing sun and moon do not erase the long-form text.
- Pill language switch: small, legible, not a decorative toggle.
- Evidence line: a small colour dot, type label and "evidence strength" line.
- Configurator step bar, option groups and light finish panel: the same cream glass, hairline and mono/serif hierarchy as the working surfaces; a light glass step strip, ink option rows with colour-coded Skills, a live KPI card and a final request panel that lifts over the artifact.
- Evidence artifact: a WebGL armillary whose mark and week-ring density follows the table (768 marks across twelve sample weeks), week ticks, five glow-like Skill nodes, nested evidence shells and a stack of cream report sheets. It is the one object-led 3D moment on the site; the rest of the system remains ink, paper and native SVG.
- Data-import dialog: a cream sheet with a small drop zone, file summary, inferred field grid, validation messages and a sticky footer. The mapping grid uses the same mono labels, hairline rules and required/optional notation as the rest of the system.
- Insight entry: numbered, evidence-first, no generic card box. A hairline separates entries; the chart sits beside the reading text.
- Report card: a miniature paper artifact in the right rail, acting as both preview and navigation.
- Report paper: masthead, kicker, claim, facts, findings, next check, caveat, method.

### 5.5 Charts

Charts are native SVG. Text and stroke colours come from the theme tokens so the same component works on the daylight surfaces and on the report paper. Each chart has an accessible label. Data-ink is kept high: no 3D charts, no gradients as data, no decorative legend boxes.

## 6. Trust and content model

The design draft is honest about its status in five places:

- hero: "Prototype 01 · 2026";
- configurator: "Local engine · fixed sample" or "Local engine · uploaded CSV";
- workbench: "Prototype · fixed sample" or "Prototype · uploaded CSV", with a source tag and a local-only note;
- report: "Design draft · fixed sample · not a production analysis" or "Design draft · uploaded CSV · not a production analysis";
- data import: "The file stays in this browser and is saved once you enter the workbench."

The five findings are computed in the browser from either the deterministic synthetic sample or a locally uploaded CSV. The import dialog infers the map, exposes each required/optional field for correction, validates the table and keeps the data on this machine. The configurator's dataset, Window, Skills, Evidence and Report choices drive the Workbench/Report output; the default four-week sample review keeps its authored copy, while uploads, other windows and subsets use generated templates. Generated workbench ledes compose a short analytic paragraph from the active findings (performance, mix, cost); the Workbench report preview and Report title/standfirst recompose from the adopted subset, so the report's framing follows its contents. Generated action/caveat copy now starts from the current rows: it names the content × channel read-through mover and point change, the channel contribution behind the driver, the gap to the anomaly median, the growing channel's lead gain and cost cap, or the costliest active segment with its CPL and spend share; caveats use real driver/source labels. The recommendations remain transparent deterministic rules, not causal claims or free-form model output. An uploaded session (table, applied request and adopted subset) is saved in this browser's IndexedDB and restored on reload; Use sample + Finish removes it. The remaining boundaries are cross-device/server persistence, report-draft persistence and schema breadth: only the ten known fields are mapped. The language layer is template-based in this prototype; a real LLM adapter is out of scope until the trust and evidence contract is settled.

Each finding's data is labelled with its comparison window and a caveat. The design intentionally distinguishes contribution from causation, and observation from instruction.

## 7. What is still open

- The full narrative homepage sections (case, method, research) are not built.
- Uploads are stored locally in IndexedDB for restore on reload; there is no server-side data room, cross-device sync, multi-file join or arbitrary schema editor. Report title/standfirst edits and sample-only sessions still reset on reload. The generated copy for uploads, alternate windows and Skill subsets also needs an owner review.
- The final security and privacy posture, evaluation metrics and research protocol will be documented in the next phase.
- The résumé's public phone number is intentionally not shown on the About page; the supplied résumé itself still contains it. If it should be public, it can be added in one line.
- The Hero currently uses the approved procedural petal look. Live-action petal footage was the earlier stated preference; substituting it without breaking the ring/scatter interaction remains an open asset decision.
- The sun/moon clock, dusk, cloud drift, the Hero's shared-sky handoff and the About night veil are a first pass and have not yet been reviewed by the owner. The Workbench sheet's opacity, the About text switch point and the Data Descent copy-card handoff should also be checked with real review.

## 8. Why this direction is the right base for the next round

The first draft needs to do three things before adding more sections: prove the hero's quality bar, make the workbench feel like a real product with real judgment and evidence, and show a report that could plausibly be used in a meeting. This draft does those three things with one coherent design system, and now makes that system a scroll-driven day-to-night sky from the Hero through to the Report, plus the Skills Configurator, local CSV import, local engine and local IndexedDB session restore as the request layer. The next round can add report-draft persistence and the full homepage narrative without reintroducing a second visual world.
