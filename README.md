# Corollary / 明析

> **Every conclusion has a receipt.**  
> 每个结论，都有据可查。

A browser-local weekly review prototype for content operations. It compares two periods, shows where lead changes concentrate, and puts checked findings into a report. Numbers are computed from the bundled synthetic sample or a CSV selected on the user's device.

**Live:** [https://corollary.mingxi-corollary.workers.dev/](https://corollary.mingxi-corollary.workers.dev/)

## Current version

- **Northline Migration background.** Four WebGL scenes replace the previous sky and petal effects: a snow goose vortex on the hero, a moon beside the example finding, frozen dawn through the six-chapter tour, and a close creature pass. Homepage transitions use a circle reveal, tilted wipe and crystal magnifier. Inner pages use restrained fixed-scene backgrounds. Pointer fluid distortion is a homepage enhancement only.
- **Homepage flow.** The monochrome hero presents the brand and analysis entry points. **用示例数据开始分析** opens the existing four-step configurator with the built-in sample; **看咨询降幅拆解示例** scrolls to the explained example without changing the route. Start, upload, and return-to-configuration links share that real configurator.
- **Configurator → Workbench → Report.** The configurator applies Window, Skills, Evidence and Report choices to the Workbench and Report. Uploaded CSVs are parsed and validated in the browser, including field mapping and recoverable invalid-row feedback. Local session restore uses IndexedDB.
- **Traceable findings.** Findings carry expandable exact-value audits, a distinction between descriptive arithmetic and causes, and report selection with undo. Report titles and standfirsts can be edited, exported as Markdown, printed, and summarized for a weekly meeting. Pending configuration edits preserve the previous result and hand-edited report.
- **Guide and product case.** The illustrated guide and product case remain available at `#/guide` and `#/case-study`.

The interface is bilingual (Chinese and English), responsive, and built as a single offline HTML file. All text, textures, models and fonts are bundled locally.

## Run locally

```bash
pnpm install
pnpm dev          # http://127.0.0.1:5173
pnpm build        # typecheck + single-file production build in dist/index.html
pnpm preview
```

Open `design-draft-01.html` directly for the same self-contained build. A local preview previously used `http://127.0.0.1:8787/`; that is only a static server on the development machine, not a public endpoint.

## Tests

The browser checks use Microsoft Edge through Playwright and run against the built single-file HTML.

```bash
pnpm run typecheck
node scripts/qa.mjs             # offline baseline, configuration, upload, persistence, responsive
node scripts/qa-p0.mjs          # homepage buttons, finding audit, report copy state
node scripts/qa-reanalysis.mjs  # upload → change settings → cancel/apply
node scripts/qa-migration.mjs   # four Northline scenes, transitions, audio state, 390px
```

## Deploy

The public build is an assets-only Cloudflare Worker named `corollary`, serving `dist/index.html` at [corollary.mingxi-corollary.workers.dev](https://corollary.mingxi-corollary.workers.dev/). `wrangler.jsonc` is the deployment configuration.

```bash
pnpm exec wrangler login
pnpm run deploy:cloudflare
```

Wrangler stores its credentials outside this repository. GitHub Pages and automated CI deployment are not configured.

## Assets and dependencies

- **Three.js r160-class rendering dependencies** are supplied by the project's installed `three` package; models and textures specified for Northline are stored under `src/assets/northline/` for offline use.
- **Exo 2** is bundled locally (weights 300, 400, 500) with its SIL Open Font License in `src/assets/northline/OFL.txt`. Noto CJK subsets support Chinese text.
- **Snow goose, snow bunting and snowy owl models** are from `MahumSamar/sky-creatures-models` at tag `v1`.
- **Northline sky, moon, dawn and crystal imagery** are bundled from the supplied migration scene art. All backgrounds are monochrome in the interface.
- **GSAP with ScrollTrigger and CustomEase**, **Lenis 1.1.13** and **Three.js** are installed under their respective licenses.

## Privacy

Uploaded CSV files are processed locally in the browser. There is no analytics, API backend, account system, or personal contact page. Only the uploaded dataset and its session state are stored in the local browser when a CSV is applied.
