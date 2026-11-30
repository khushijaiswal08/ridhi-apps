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
