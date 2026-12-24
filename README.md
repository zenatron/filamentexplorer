# Filament Explorer

**Pick a 3D printing filament by what the part has to survive and what your printer can actually print.**

205 materials, from PLA to PEEK, moon dust and sinterable steel, on shared scales. Every measurement traces back to a published datasheet or spec table, is marked as an estimate, or says **No data**. Tell it your printer once and everything it can't print gets flagged with the reason.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/explorer-dark.png">
  <img alt="Explorer view: materials as range bars for strength, stiffness, toughness, heat and cost, with printing requirements on the right" src="docs/screenshots/explorer-light.png">
</picture>

## What's in it

### Explorer
Every material as a row of range bars on fixed scales, so a glance compares PETG to PA6-CF honestly. Sort by any property, filter by family or by what the part needs to do (high heat, impact, low creep, chemical resistance and so on), or switch to cards. Filters and sorting live in the URL, so a link shares the exact list.

The **Printing** column shows the nozzle range, a 1–10 difficulty bar and icons for what the material asks of you: ventilation, toxic fumes, drying, an enclosure, a heated chamber, a hardened nozzle, a flexible-friendly extruder, warping and annealing. Hover any icon for the specifics; the **?** opens a legend.

<img alt="Card layout" src="docs/screenshots/cards-light.png">

### Your printer
Pick from 96 printer presets or set the nozzle, bed, enclosure, hardened nozzle and filament dryer by hand. Materials your setup can't print sink below an *Out of reach* divider with the reason in amber ("Needs hotter nozzle · heated chamber"), or you can hide them.

### Spec sheet
One click opens a full sheet: mechanical and thermal ranges with their test standards, printing settings, a fumes note, a **post-processing** section (annealing schedules from the manufacturer, acetone or alcohol smoothing, dissolving supports, finishing, sanding-dust warnings), what it's good and bad for, alternatives, and links to every datasheet behind the numbers.

| | |
|---|---|
| <img alt="Spec sheet for PET-CF" src="docs/screenshots/sheet-light.png"> | <img alt="Printing and post-processing sections for PPA-CF" src="docs/screenshots/sheet-post-dark.png"> |

### Ashby chart
Plot any property against any other, log or linear, the way materials engineers do. Dots are typical values, whiskers are the range, family envelopes show the territory. Drag to zoom, click a dot to pin it, click a family to see it alone.

<img alt="Ashby chart: strength against print difficulty" src="docs/screenshots/ashby-dark.png">

### Matcher
Start from a common part (wall bracket, car interior, gasket, electronics tray) or describe your own: where it lives, what it has to be and a budget. It ranks materials your printer can make, explains each score and flags what to watch out for.

<img alt="Matcher" src="docs/screenshots/matcher-light.png">

### Compare
Up to six materials side by side: a radar of the big six properties and a full table with the best value in each row marked. The comparison lives in the URL, so a link shares it.

<img alt="Comparing six materials" src="docs/screenshots/compare-dark.png">

### Search everywhere
On the Explorer, search filters the list as you type. On every other view it opens a list of matches with keyboard navigation; press <kbd>/</kbd> from anywhere.

<img alt="Search results on the Ashby view" src="docs/screenshots/search-light.png">

### Built for phones first

| | | | |
|---|---|---|---|
| <img alt="Explorer on a phone" src="docs/screenshots/mobile-explorer.png"> | <img alt="Spec sheet on a phone" src="docs/screenshots/mobile-sheet.png"> | <img alt="Matcher on a phone" src="docs/screenshots/mobile-matcher.png"> | <img alt="Compare on a phone" src="docs/screenshots/mobile-compare.png"> |

Light and dark follow the system setting.

## Where the numbers come from

181 of the 205 materials cite at least one published source, about 220 in all. They are mostly manufacturer datasheets from Bambu Lab, Polymaker, Prusament, Siraya Tech, Essentium, BASF Forward AM, Victrex, Zortrax, Stratasys, 3DXTech and others, plus reseller spec tables for rare filaments. Some rare materials only publish a density or print settings. The raw values live in [`src/data/sources.ts`](src/data/sources.ts) and the ranges are computed from them, never typed in by hand:

- **min / max** span every sheet's value ± its stated deviation; **typical** is the median.
- **Nozzle and bed** are the union of the recommended ranges; **drying** uses the lowest temperature any sheet recommends.
- **Max use temperature** is capped at the lowest heat deflection temperature.
- Common materials: anything no sheet covers is shown with an **est.** marker.
- Rare and exotic materials (`exotics.ts`): nothing is estimated. Unpublished measurements say **No data**, sort last, and are never scored as zero. Handling advice and ratings start from the closest common material, which the sheet names.
- Many rare filaments have no public datasheet, so some values come from a reseller's spec table. The source note says so.
- Toughness is notched Charpy or Izod impact in kJ/m². Unnotched or unstated tests are left out rather than mixed in.

Printed parts vary with brand, slicer settings, orientation, moisture and annealing. Treat these as ranges to choose with, not values to design to.

## Stack

[Astro](https://astro.build) with a single React 19 island, [d3](https://d3js.org) scales and shapes for the charts, [Lucide](https://lucide.dev) icons and plain CSS custom properties. No backend: it builds to static files.

```text
src/
├── components/     App shell and views (FieldView, AshbyView, MatcherView, CompareView, SpecSheet, …)
├── data/
│   ├── filaments*.ts   Material records: properties, printing, ratings, uses, alternatives
│   ├── exotics.ts      Rare and industrial filaments, and named variants of common ones
│   ├── sources.ts      Datasheet values per material, and the code that turns them into ranges
│   └── post.ts         Post-processing guidance
├── lib/            Scales, filters, matcher scoring, printer presets, URL and local state
└── styles/         One global stylesheet with light and dark tokens
```

## Run it locally

Needs [Bun](https://bun.sh).

```sh
bun install
bun dev          # http://localhost:4321
bun run build    # static site in dist/
bun run preview  # serve the build
```

Deploys to any static host. On Vercel, import the repo and keep the Astro defaults.

## Contributing data

Found a datasheet for a material that isn't sourced yet, or a number that's off? Add a `Sheet` entry for that material id in `src/data/sources.ts` with the product name and a link to the PDF, and the ranges update on the next build. Please only use manufacturer-published values.
