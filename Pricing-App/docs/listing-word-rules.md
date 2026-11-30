# Listing word rules — sizes, search terms, suggestions

The one place these rules live in code is `src/app/listing/listing-rules.js` (the suggestion-words rule `lrSuggestWords`, the title fix
`lrTitleFix`, the detectors). Every screen that suggests or checks text uses it: Listing Health, Listing Errors, Listing Workspace, Fix all
titles, Fix all search terms, the Title optimiser, the Season planner, Create Listing and every ✨ AI suggestion (`listing-ai.js`).
Sellora only suggests: nothing is sent to Amazon until a person checks it (Check with Amazon → approve).

## Size order — length × breadth, the bigger number first (manager, 30 Nov 2026)

- Sizes are written **length × breadth, the bigger number first**, exactly like Amazon's size buttons on our listings:
  **120x80, 118x70, 90x60, 70x52**. Squares are as they are (**54x54, 60x60**). A round size is one number (**70 Inch**).
- Plain `x` in titles (`120x80 Inch`, or `120 x 80 Inch` where the family writes it so) — never `×` (that is a size *format* matter, not an order one).
- **Wrong:** smaller first — `80x120`, `70x118`. The finding reads:
  **Size order — 80x120 should be 120x80 (length × breadth, bigger first)**, with the field when it is not the title
  (`— in the bullet 2`, `— in the description`, `— in the search terms`, `— in the size attribute`).
- `120 × 80` is **never** a size order error.
- Level: **Can wait** (the lowest). Existing listings are never changed on Amazon by this rule; the fix is ready in Fix all titles and in the
  Workspace sheet **⬇ Sizes written smaller-first** (Brand, Family, SKU, Field, Current, Suggested, with the counts per brand and family).
- Every suggestion (rule-based or ✨ AI) writes sizes bigger-first; a smaller-first size it finds in existing text is turned round in its own
  way of writing (`70 x 118 inches` → `118 x 70 inches`) and listed under **Fixed:**.
- Code: `lrDimWrong`, `lrDimPair`, `lrSizeBigFirst`, `lrDimAll`; the switch `LR_SO_ON` (false = the rules before 30 Nov, for the tests).
  Tests: `tests/size-order-test.js`, `tests/create-prepare-test.js`, `tests/rule-pin-test.js` (counts with the switch off = the old pins).

## Search terms

- Our brands (Ridhi, Whimsical Corner, CPC, Cotton Print Club) and the important words (print, block print, hand block print, blockprint,
  hand, handmade, hand printed) are kept once each — they may repeat the title. For a ✨ AI suggestion "already in the title" is never an issue.
- Phrases stay together: hand block print, block print, hand printed, colour phrases (natural spring, navy blue).
- Always out: repeats, other brands' names, another colour / size, a shape the size does not say (54x54 is Square: no "rectangular"), low-value
  words, leftovers.
- **Fragments** (30 Nov 2026): a word that means nothing alone — `seater` without its number — goes (`6 seater` stays) and is never added.
- **Seasons — one rule** (30 Nov 2026): a season word (christmas, xmas, halloween, thanksgiving, easter, valentine, hanukkah, diwali, eid,
  ramadan, passover, fall, autumn, spring, summer, winter, holiday, patrick, independence, mothers, fathers, newyear) stays **only when the
  listing itself says that season** (its title); otherwise it goes — every season word alike ("fall" is never kept while "holiday" goes).
  The Season planner adds the seasons in their window.
- At most 249 bytes (spaces and ; , . do not count).
- ✨ AI = correct, not rewrite: the AI gets the current search terms and changes as few words as it can; the card shows
  **Kept N · Removed N · Added N** (three short lines, the whole lists under *Show details*).

## Create Listing — likely typos (30 Nov 2026)

Before Check with Amazon, a suggestion only (one click to take it, never blocking): a percent typed as a 5 (`1005 cotton` → **100% Cotton**),
and a colour, fabric or material 1–2 letters off one the family already writes (`Nature Spring` → **Natural Spring**).
