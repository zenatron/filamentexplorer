# Filament Explorer

**Pick a 3D printing filament by what the part has to survive and what your printer can actually print.**

82 materials, from PLA to PEEK and sinterable steel, on shared scales. Every number traces back to a manufacturer datasheet or is marked as an estimate. Tell it your printer once and everything it can't print gets flagged with the reason.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/explorer-dark.png">
  <img alt="Explorer view: 82 materials as range bars for strength, stiffness, toughness, heat and cost, with printing requirements on the right" src="docs/screenshots/explorer-light.png">
</picture>

## What's in it

### Explorer
Every material as a row of range bars on fixed scales, so a glance compares PETG to PA6-CF honestly. Sort by any property, filter by family or by what the part needs to do (high heat, impact, low creep, chemical resistance and so on), or switch to cards.

The **Printing** column shows the nozzle range, a 1–10 difficulty bar and icons for what the material asks of you: ventilation, toxic fumes, drying, an enclosure, a heated chamber, a hardened nozzle, a flexible-friendly extruder, warping and annealing. Hover any icon for the specifics; the **?** opens a legend.

<img alt="Card layout" src="docs/screenshots/cards-light.png">

### Your printer
Pick from 56 printer presets or set the nozzle, bed, enclosure, hardened nozzle and filament dryer by hand. Materials your setup can't print sink below an *Out of reach* divider with the reason in amber ("Needs hotter nozzle · heated chamber"), or you can hide them.

### Spec sheet
One click opens a full sheet: mechanical and thermal ranges with their test standards, printing settings, a fumes note, a **post-processing** section (annealing schedules from the manufacturer, acetone or alcohol smoothing, dissolving supports, finishing, sanding-dust warnings), what it's good and bad for, alternatives, and links to every datasheet behind the numbers.

| | |
|---|---|
| <img alt="Spec sheet for PET-CF" src="docs/screenshots/sheet-light.png"> | <img alt="Printing and post-processing sections for PPA-CF" src="docs/screenshots/sheet-post-dark.png"> |

### Ashby chart
Plot any property against any other, log or linear, the way materials engineers do. Dots are typical values, whiskers are the range, family envelopes show the territory. Drag to zoom, click to pin.

<img alt="Ashby chart: heat against cost" src="docs/screenshots/ashby-dark.png">

### Matcher
Describe the part (indoors or outdoors, hot car, sub-zero, harsh chemicals, rigid, survives drops, flexible, constant load, gears) and a budget. It ranks materials your printer can make, explains each score and flags what to watch out for.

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

29 of the 56 materials are checked against 53 manufacturer technical datasheets from Bambu Lab, Polymaker, Prusament, Siraya Tech, Essentium, BASF Forward AM, Victrex, Zortrax and Stratasys. Their raw values live in [`src/data/sources.ts`](src/data/sources.ts) and the ranges are computed from them, never typed in by hand:

- **min / max** span every sheet's value ± its stated deviation; **typical** is the median.
- **Nozzle and bed** are the union of the recommended ranges; **drying** uses the lowest temperature any sheet recommends.
- **Max use temperature** is capped at the lowest heat deflection temperature.
- Anything no sheet covers is shown with an **est.** marker. Materials with no datasheet yet say so on their sheet.
- Toughness is notched Charpy or Izod impact in kJ/m². Unnotched or unstated tests are left out rather than mixed in.

Printed parts vary with brand, slicer settings, orientation, moisture and annealing. Treat these as ranges to choose with, not values to design to.

## Stack

[Astro](https://astro.build) with a single React 19 island, [d3](https://d3js.org) scales and shapes for the charts, [Lucide](https://lucide.dev) icons and plain CSS custom properties. No backend: it builds to static files.

```text
src/
├── components/     App shell and views (FieldView, AshbyView, MatcherView, CompareView, SpecSheet, …)
├── data/
│   ├── filaments*.ts   Material records: properties, printing, ratings, uses, alternatives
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
