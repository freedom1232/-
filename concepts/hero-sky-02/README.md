# Hero Direction 02 — Blue Sky / Falling Petals

**Status: approved and implemented.** The owner selected this direction (“用这一版”), and the production Hero now uses the same sky photograph, ring geometry, petal counts, typography and CTA palette. This folder remains the design reference; the production petal field is drawn in Canvas 2D with `src/components/HeroPetals.tsx`.

> **Later direction:** the owner subsequently asked for the whole site's visual style to be unified and chose the full-site, bright-sky direction. The workbench, report, About page and Data Descent now use this same daylight world, which scrolls through dusk to night, gradually thins the ambient petals, moves the sun clockwise from 2 to 5 and the moon from 8 to 9, and pans the middle clouds. The Hero's round down-arrow CTA now scrolls into Data Descent rather than linking straight to the workbench. This folder still defines the Hero's sky/ring composition; the “Hero only” constraint below is historical. The production Hero now shares the fixed scroll sky (its own sky image is only a hidden loader preload, while its petal field and local sunwash/mist remain in front), so the clock also runs in the Hero itself; the ambient petal field fades in as the Hero scrolls away.

## What the owner asked for

- Replace the night point-cloud garden with petals falling through a blue sky.
- Use real sky photography/video and real petal footage. (The real sky photograph was used; the production petal layer uses the approved procedural petal look rather than live-action footage.)
- At this stage, change **only the Hero**; the workbench and report kept their then-current dark/light system. (Later superseded by the full-site daylight unification.)
- Remove the old canopy but keep the loader, cursor wind and the CTA hover/focus scatter interaction.
- Deep ink-blue title text, with the gold emphasis retained (“据” / “receipt”).

## What this comp shows

- Real blue-sky photography: Pexels photo [#11234523](https://www.pexels.com/photo/white-cloud-on-sky-11234523/) by Aleksandr Gorlov, downloaded to `sky.jpg`.
- White / blush / pink petals at three depths, generated as SVG placeholders to test composition, scale, density and depth of field.
- Deep ink typography and CTA on a bright field; the gold emphasis stays on the brand word.
- The existing Hero composition, navigation, kicker, subcopy, CTA placement and mobile structure.
- English and Chinese variants; the English variant uses Instrument Serif for the headline.

## Latest revision — circular petal ring

The owner then supplied a screen recording of the original Lilac Arbor reference and asked for more petals concentrated on the **left and right sides**. After that pass, the owner refined the direction: the petals should form a **roughly circular ring**. This version follows the ring request.

- Desktop: 240 petals (150 far, 70 mid, 20 foreground).
- Mobile: 120 petals (76 far, 34 mid, 10 foreground).
- Most petal centres sit in an annulus around the central reading field, with an inner radius of 0.26× the short edge and an outer radius of 0.48×. The result reads as a loose circular wreath rather than a perfect geometric circle.
- About 10% of the petals are allowed to stray outside the ring (fewer for the largest foreground petals) so the ring keeps a natural, falling-petal feel instead of a rigid diagram.
- The image uses only the reference's distribution logic, not its artwork, copy or night-time palette.

The overall comp remains 1440×900 for desktop and 390×844 for mobile. The sky, typography and CTA palette are unchanged from the previous passes.

## Production follow-through

- The production Hero keeps the 240 desktop / 120 mobile counts, the 0.26–0.48× annulus, the deep ink and gold type, and the deep-ink CTA.
- The production adds the loader restyle, Canvas petal animation (float, flutter, falling strays, dust), pointer wind, CTA scatter/return, reduced-motion static frame and a no-canvas fallback.
- The procedural petals in the production build are individual Canvas sprites generated at runtime; no video is used for the petal layer.
- Live-action petal footage was the owner's earlier stated preference, but the approved comp (and this implementation) uses the procedural petal field. Real footage remains an open asset decision.
- At the time of this pass, the workbench/report/About screens were intentionally left unchanged; they were later brought into the same daylight system.

## Review questions

1. Is the composition right: huge centered serif type, deep ink on blue, gold word, deep-ink CTA circle?
2. Is the circular ring right — thicker/thinner, smaller/larger, and how many strays outside the ring?
3. Is this sky (clean blue with a wispy cloud band) the right mood, or should the final sky be more clear or more cloud-heavy?
4. Do you have a reference for the final petal footage, or should the next pass source commercial-use real petal video?

## Files

- `index.html` — viewable comp; use `?lang=en` for English.
- `sky.jpg` — the real sky photograph.
- `../../shots/hero-sky-concept-desktop-zh.png`
- `../../shots/hero-sky-concept-desktop-en.png`
- `../../shots/hero-sky-concept-mobile-zh.png`
- `../../scripts/shoot_hero_sky_concept.mjs` — captures the three artboards with Playwright/Edge.

## Provenance

- Sky photo: Pexels #11234523 by Aleksandr Gorlov, used under the Pexels license (free for commercial use; attribution not required).
- All petals in this comp are original SVG shapes generated in the page; they are not copied from reference sites.
- Fonts are the project's self-hosted fonts (Latin via Fontsource, Chinese subsets in `src/assets/fonts`), used under their open-source licenses.
