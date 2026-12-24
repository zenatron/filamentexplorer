# UI and UX review

Reviewed with 205 materials, then fixed. Checked by script on the production build in headless Chromium, on desktop (1440×900), phone sizes (360, 390 and 600 px wide) and a tablet size (820 px). Not tested: Safari, Firefox, a real phone, or a screen reader.

## Fixed

| Problem | Now |
|---|---|
| Back left the site when a spec sheet was open | Back closes the sheet, or returns to the previous sheet or view |
| Keyboard focus escaped the sheet and was lost on close | Focus stays in the sheet, then returns to the row that opened it |
| The page scrolled behind the sheet | The page is locked and keeps its place |
| Filters and sorting were lost on reload and couldn't be shared | They are in the URL |
| Most filters were missing on phones | A Filters button opens all of them in a panel, with a live result count |
| Clicking a family hid it | Click shows only that family; click more to add them. Same on the chart |
| The list opened on specialist nylons | It opens on the easiest materials to print, starting with PLA |
| The default chart left out 117 materials | It opens on Strength vs ease, which leaves out 49 |
| Numbers for out-of-reach materials were too faint | Only the bars and icons fade |
| Copy link gave no feedback | It says “Copied”, and copies a clean link to that material |
| “Nothing matches” was a dead end | It offers to drop the filter that is in the way, with result counts |
| About 1,050 labels were under 12 px | 12 px is the minimum, except the “?” inside help buttons |
| “Printing & properties” made the filter rail long | It can be collapsed, and stays that way. It starts open, because hiding it made those filters hard to find |
| Flexible, ESD-safe and Flame-retardant were listed twice | Listed once, under “Printing & properties”, where they can be required or excluded |
| “No data” appeared twice per row in the sheet | Shown once |
| The theme button cycled through hidden states | It opens a menu: Match system, Light, Dark |

## Phones and touch

| Problem | Now |
|---|---|
| iOS zoomed in when a field was tapped | Every field is at least 16 px on touch screens |
| Many buttons were 16–34 px | Buttons and fields are 44 px and chips 40 px, from one set of rules in `global.css` |
| Only a material's name opened its datasheet | The whole row or card does |
| The chart started more than halfway down the screen | Axes fold away and the notes sit under the plot |
| The chart couldn't be zoomed by touch, and dots were hard to hit | Pinch to zoom; a tap picks the nearest dot |
| All 205 materials were drawn before anything responded | The first 24 are drawn straight away and the rest while the browser is idle, so find-in-page still works |
| “My printer” took five lines and repeated its count | Printer, one line of limits, dryer and a “Printable only” switch. The limits open up when you tap Edit |
| Picking a printer or material opened a small list under the field | It opens a panel with brand or family chips. The material panel stays open so you can add several |
| Matcher results started below the form, out of sight | The best match stays at the bottom of the screen until you reach the results |

## Pickers and Matcher

| Problem | Now |
|---|---|
| The “?” sat above the middle of its circle | It is drawn as a shape and measures centered at both sizes |
| Compare search missed brands and product names | It finds both, and shows strength, heat and price for each result |
| The Matcher started blank and stopped at five results | Nine common parts to start from, and a button to show more |
| The Matcher couldn't ask for strong, lightweight, ESD-safe or flame-retardant | It can |

## Motion

Borrowed from printing, short, and switched off by the reduced motion setting: dropdown spools pay out filament, range bars extrude, the logo prints itself while the site loads, and each property icon acts out its meaning (a brittle strand snaps, a sintered part shrinks). New property icons need an `--act` in `global.css`.

## Changed for the larger catalog

- Unpublished values say “No data” with a dashed line and sort last in both directions. “No break” still shows as a real result.
- Availability filter: Common, Niche, Industrial, Discontinued.
- Search finds product names, makers and variants, and shows “Sold as …” when that is why a row matched.
- The Matcher no longer treats a missing value as a good or bad one, and skips supports and discontinued materials.
- The Compare radar says which points sit at the center only because nothing is published.
