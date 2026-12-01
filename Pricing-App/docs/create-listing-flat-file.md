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

## Amazon's real template layout (TABLECLOTH_2.xlsm, 1 Dec 2026)

- **Row 1** = `settings=feedType=256&…&labelRow=4&attributeRow=5&dataRow=7…` plus settings2…N (base64). The label, attribute and data rows
  are read from there, never assumed. Row 1 is kept byte for byte.
- Row 3 holds groups, row 4 labels, row 5 field codes. Row 6 is **Amazon's example** (ABC123 / Adidas Blue Sneakers); it is never ours and
  is blanked in the .txt. Our rows start at row 7.
- **Product type**, first found wins: AttributePTDMAP B1 → row 1's settings → a one-value product type list → the file name, when written
  as Amazon names its files (TABLECLOTH_2 → TABLECLOTH) → typed by the person.
- **Columns** are mapped by their row-5 code. The `[marketplace_id=…]` / `[language_tag=…]` / `[audience=…]` selectors are ignored. A value
  column only: `color…#1.standardized_values#1` (Color Map) is not the colour.
- **Allowed values**, first found wins: the sheet's dropdown validations → "Dropdown Lists" (a column headed by the code or label) →
  "Valid Values" (a row naming the label, "Color Map - [ tablecloth ]", with its values beside it). Required columns come from Data
  Definitions (by code, else by label).
- **The download** keeps every other part byte for byte: the other 9 sheets, the macros, the workbook, the shared strings. An **.xlsm
  stays an .xlsm**. Only the Template sheet's data rows are written. The calculation chain loses only cells we replaced.
- **Listing Action** uses the template's own wording ("Create or Replace (Full Update)").
- Tests: `tests/flat-file-real-test.js` (that exact structure, 345 columns, 2 colours × 2 sizes downloaded and re-opened).

## Step 3 never empty + the real template's columns (1 Dec 2026)

- **Cause of the empty step 3:** the card's own redraw (`ffRedraw` — a price typed, Check rows, a template or draft read finishing) called
  `ffHtml()` without `{ wizard: true }`, which draws nothing while the 3 steps are on. So the first redraw replaced the rows with nothing.
  It now redraws as the wizard's card; anything it cannot draw redraws the whole screen.
- **Step 3 says what is missing** with a button back: "Choose Amazon's TABLECLOTH template in Step 1", "Add at least one size in Step 2",
  "Add at least one colour in Step 2", "Put the text in the listing in Step 2". A drawing error is shown in the step and logged, never hidden.
- **Sizes** in the Size column and the table, our textiles: house style — `60x90` → `90x60 Inch`, `90 Round` → `90 Inch Round` (one number,
  never `90x90` or `×`), shape Round. Titles follow the one house title rule (`… Round Tablecloth 90 Inch`). The SKU never changes.
- **Real template columns** (seen in TABLECLOTH_2.xlsm):
  - the price only in "Your Price USD (Sell on Amazon, US)" — never min / max allowed price, sale price, Amazon Business (B2B), Brazil or Mexico;
  - columns of another marketplace or the B2B audience are never filled;
  - one value per attribute: Material / Fabric Type #1 only (#2…#5 empty); Data Definitions' "Required" counts for #1 only;
  - Fabric Type = the material (our textiles); Product Id Type / Product Id = `amzn1.volt.ca.product_id_type / _value` ("GTIN Exempt"
    when ticked); the brand as the template lists it (CPC → "CPC COTTON PRINT CLUB", Whimsical Corner → "THE WHIMSICAL CORNER"; a brand
    it does not list → "this template was downloaded from another account"); list values written as a path ("… > Tablecloths
    (tablecloths)") matched by the code in brackets; Rectangle ↔ Rectangular;
  - a number in a price column whose list is only Amazon's "Delete Offer" command is fine;
  - the variation theme: the family's own when the family exists, else the exact pair (COLOR/SIZE, SIZE, COLOR) — never
    COLOR/ITEM_LENGTH/SIZE.
- Tests: `tests/create-step3-test.js` (a stub page where #ffBox really sits in the pane, so a redraw replaces it as a browser does; both tabs,
  Round sizes, 1 × 1). `tests/tablecloth2-fixture.js` rebuilds Amazon's real template from `tests/fixtures/tablecloth-2-structure.json`
  (its structure only: sheets, groups / labels / field codes, the example row, Data Definitions, every list — it parses identically).
