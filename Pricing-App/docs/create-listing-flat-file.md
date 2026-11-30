# Create Listing — "Flat File Pro" (manager's spec, 30 Nov 2026)

Create Listing's start has two cards:

- **A · From our SKU (existing)**: the clone, a new colour or size in one of our families (`create-listing.js`, unchanged).
- **B · New — from competitors**: a product we do not sell yet (`create-new.js`, every name `cn` / `CN`).

Nothing in either is sent to Amazon by Sellora except through **Check with Amazon → approve** (the one send path); the test site
never sends.

## Phase 1 — B · New, from competitors

1. **B1 · Competitors** — paste up to 5 ASINs or Amazon links (`/dp/`, `/gp/product/`, `/gp/aw/d/`, `?asin=`); anything else is named
   as not an ASIN (`cnParse`).
2. **B2 · What they write** — **Fetch** reads them, READ-ONLY:
   - `?lfix=comp` (Pricing-API `ListingCreate.gs lcreateComp_`): Catalog Items attributes, summaries, sales ranks, product types,
     classifications, and the buy-box price. **Not deployed yet.**
   - Until then: the live `?lfix=cat` — title, bullets and attributes; rank, price and product type are said to be missing.
   - Five small cards side by side, and **Common words** (used by at least half of them, at least 2; never a brand name).
   - Their A+ and Amazon's "Top highlights" are in no API — never read; we write our own.
3. **B3 · Our listing** — brand (the screen's), product type (the competitors' most common one, editable), product word, colour, size
   (length × breadth, bigger first), material, design / pattern, print words (Hand Block Print), price.
4. **B4 · Write it** — **✨ Generate**: the AI page task `new_listing` (`ListingAI.gs`, not deployed yet). Without the AI, our rules
   prepare the options from the typed facts only.
   - 3 titles (pick 1), in our order: Brand · Colour · Hand Block Print · Shape · Product · Size Inch.
   - 7 bullets: tick up to the product type's maximum (Amazon's schema, `bullet_point maxItems`, default 5; "5 of 5 allowed"),
     drag or ↑ ↓ to reorder.
   - Item Highlights (`title_differentiation`, 125), a description, search terms.
   - Every option is fixed and checked by the same rules as the rest of Sellora (`aiTitleAutoFix`, `lrSizeBigFirst`, `aiTextSwap`,
     `aiKwClean`, `aiCheck`).
   - **Copied-phrase guard** (`cnCopied`): any run of 8+ words a competitor's title, bullets or description also has is flagged
     🟠 Important ("copies 12 words from B0…: “…”"). The AI is told to use the competitors as inspiration only.
   - Picking is never blocked.
5. **Use selected** fills the normal form:
   - The text: title, the ticked bullets in their order, description, search terms (then the box's own word rule), Item Highlights.
   - The basics: product type, colour, size, price, material, and the item type keyword our own listings of that product type use.
   - The new family: the theme our listings of that product type use; the parent SKU box.
   - The required fields are read from the schema.
   - The rest of Create Listing then works as for a clone.

## Phase 2 — Bulk variations + flat file

A card under Create Listing's content (`flat-file.js`, every name `ff` / `FF`), for either start, once there is a product type.

1. **Amazon's template**, once per product type: Seller Central → Add Products via Upload (.xlsm / .xlsx).
   - Sellora reads the **Template** sheet:
     - the attribute-name row (`item_sku`… or `contribution_sku#1.value`…);
     - required columns (the *Data Definitions* "Required?" column, or a Required / Optional row);
     - valid values (the sheet's dropdown lists: named ranges, sheet ranges, inline lists; an `INDIRECT` list is a dependent one and is
       not checked).
   - Kept **shared** per product type: `history/fftpl_<PT>_<n>`, the file in base64 chunks; chunk 0 holds who and when.
   - Shown as "template from <date>" with **Replace**. The test site keeps it in the browser only.
2. **Colours × sizes** → every child row plus the **parent row**.
   - The parent row carries parentage Parent and a variation theme from the template's values (SizeColor / Color / Size by what varies).
   - `Natural Sage = 305` gives a colour its own design code.
   - Sizes are written length × breadth, bigger first.
   - Each row has a shape from its size, a price per size, a quantity, and a UPC or GTIN-exempt. Required columns the family has no value
     for become table columns (fill all, or per row).
3. **SKU generator**: `{PREFIX}{DESIGN}-{L}{B}` → RTC305-12080. Tokens: `{SIZE}`, `{COLOR_CODE}`, `{COLOR}`, `{N}`.
   - Each SKU is checked against every SKU Sellora holds (both brands) and the rest of the file. A duplicate is red and blocks the
     download.
4. **Each row's text** = the chosen title, bullets, description, keywords and Item Highlights, with the row's colour, size and shape swapped
   in by the clone's rules (`aiTitleFacts` → `aiTitleAutoFix` / `aiTextSwap`).
   - The parent's title has no colour, size or shape.
   - Click a row (or press Enter) to change its text or cells; the change is kept as an override. ↑ ↓ move between rows.
   - The table draws only the rows in view.
5. **Check rows**:
   - Errors (they block the download): SKUs, price, the 200-character title limit, the template's required columns, and its values
     exactly as listed ("blue" → did you mean "Blue"?).
   - Warnings (allowed): our house-style title checks. Each row is judged as a new listing.
   - The list is grouped by problem.
6. **Download flat file**: the uploaded template's own Template sheet, filled from its first data row.
   - Exact columns; price and quantity are written as numbers.
   - Every other sheet and the dropdowns are kept.
   - An .xlsm's macros and calculation chain are left out, so the file opens as an .xlsx.
   - Or a tab-delimited **.txt** (the header rows, then the rows).
   - Named `<product type>-<design>-<date>.xlsx`.
   - Sellora sends nothing: the person uploads the file in Seller Central.
7. **The draft** is kept with Create Listing's draft in the browser, and shared per person (`history/ffdraft_<person>`) so it can be
   continued on any computer.

Tests: `tests/create-new-test.js` (phase 1) and `tests/flat-file-test.js` (phase 2, a sample tablecloth .xlsm built in the test).

## The 3-step wizard (redesign, 30 Nov 2026)

`create-wizard.js` (every name `cw` / `CW`) draws the screen; everything above works the same underneath.

- **Top:** the "Amazon data: … · next refresh ~…" line (Create Listing is one of `LM_PANES`).
- **The switch** is Listing Optimiser's own component (`.seg.sp-switch` / `.segbtn` with a `<small>` line):
  - **Existing listing** — New colour/size in our family (the clone);
  - **New listing** — Learn from competitors.
  - The last tab is remembered per person.
- **The steps** use the Season planner's `.sp-how` / `.sp-step`. One step is open at a time, with Back / Next, and a status line:
  "Step 1 ✓ · Step 2 ✓ · Step 3 — 2 errors".
  1. **Upload template**:
     - a drop zone, and the saved templates as cards (`history/fftpl_index`);
     - a template is kept under the product type it names; when it names none, the person types one;
     - the Existing tab picks the saved template of the copied SKU's product type by itself;
     - Next is disabled until a template is chosen.
  2. **What to write**:
     - Existing: our SKU. New: up to 5 competitor ASINs, shown as small chips (brand · title · size) with "Show details".
     - **Our basics:** Brand (Ridhi / Whimsical Corner / CPC), Product name, Material, Colour(s), Size(s), Pack / count, Price.
       - They are **empty** by default, with placeholders only. Missing facts show a red "fill this".
       - The competitors' real facts are offered as "From competitors: 10.5 oz (2 of 3) — use".
     - Then Generate (New) or Prepare (Existing). The step is done only when the text is **used**.
  3. **Rows & download**: prices and stock, SKUs, rows, Check rows, Download. Colours and sizes come from step 2.
- **"Single SKU, no flat file"** opens the old one-SKU form.
- **Old values never travel:**
  - an old draft is only offered ("You have a draft — Continue it / Start fresh");
  - changing tab clears every value (the template stays);
  - another product type (a template, or a copied SKU) clears colour, size, shape, pattern, material and all the text;
  - Clear draft clears everything.
- **House style only where it fits** (`create-new.js` `cnTextile`):
  - "Hand Block Print", the shape from the size, "Inch" and pattern names are used only for our textile product types (tablecloth,
    runner, napkin, placemat, cushion / pillow cover, quilt, bedding, bag…) or when typed.
  - Any other product gets the order Brand · key facts · Product · Size in its own unit, Pack (e.g. "Ridhi Activated Charcoal Moisture
    Absorber 10.5 oz, Pack of 10").
  - A textile word in its text is removed from the title or flagged (`cnLeaks`).
  - Our textile keyword rule ("needs Block Print") is not applied to it.
  - One size with no colour makes one row with no parent.
- **Plain words:** Must fix / Should fix / Optional, and "variation type: Size & colour".
- **Tests:** `tests/create-wizard-test.js` (the moisture absorbers, tab clearing, Next without a template, the same switch component).
