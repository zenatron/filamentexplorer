# UI and UX review

Reviewed with 205 materials, then fixed. Checked by script on the production build in headless Chromium, on desktop (1440×900) and phone sizes (360, 390 and 600 px wide). Not tested: Safari, Firefox, a real phone, or a screen reader.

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

## Left alone

- **Drawing only the visible rows.** Typing stays quick at 205 materials, and doing this would break the browser's own find-in-page. Worth revisiting past about 400.

## Changed for the larger catalog

- Unpublished values say “No data” with a dashed line and sort last in both directions. “No break” still shows as a real result.
- Availability filter: Common, Niche, Industrial, Discontinued.
- Search finds product names, makers and variants, and shows “Sold as …” when that is why a row matched.
- The Matcher no longer treats a missing value as a good or bad one, and skips supports and discontinued materials.
- The Compare radar says which points sit at the center only because nothing is published.
