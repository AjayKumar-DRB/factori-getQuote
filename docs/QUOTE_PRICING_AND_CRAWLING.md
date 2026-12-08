# Factori.com Quote Engine: Price Discovery, Web Scraping, Shipping & Delivery Architecture

This document explains how `@factori/api` discovers product pricing (via PostgreSQL first, then live web crawling as a fallback), stores newly scraped products back into PostgreSQL, and computes unit pricing, customization, GST, freight, and delivery timelines.

---

## 1. High-Level Discovery & Pricing Flow

```mermaid
flowchart TD
    A[Phase 1 Draft Complete] --> B[quoteEngine.ts: Query PostgreSQL CatalogItem]
    B --> C{Match found in CatalogItem?}
    C -->|Yes| D[Select best SKU by keyword match]
    C -->|No / Custom Reference URL| E[crawlerService.ts: Check CrawlCache 24h TTL]
    E --> F{Valid Cache Hit?}
    F -->|Yes| G[Use Cached Extracted Specs]
    F -->|No| H[Crawl Factori Search URL:<br/>https://factori.com/search?category_id=&q=...]
    H --> I[Firecrawl JS Scrape -> Fallback: fetch + cheerio]
    I --> J[Gemini Structured JSON Extraction + Heuristic Guard]
    J --> K[Upsert into PostgreSQL CatalogItem]
    K --> L[Save 24h Entry in CrawlCache]
    D --> M[Tier Pricing + Customization + GST + ShippingZone Freight + SLA]
    G --> M
    L --> M
```

---

## 2. How the Agent Finds Item Prices

### Path A: Internal PostgreSQL Lookup (`CatalogItem`)
Implemented in [quoteEngine.ts](file:///e:/factori/apps/api/src/services/quoteEngine.ts):
1. Queries `prisma.catalogItem.findMany` using case-insensitive category matching (`category`).
2. If multiple SKUs exist in that category (e.g., `220 GSM Oversized T-Shirt` vs `180 GSM Polo Pique`), scores each SKU by counting keyword overlaps between the buyer's `product` / `requirementDetails` and `skuName + specs`.
3. Reads the matched record's:
   - `tierPricing` (`1–99`, `100–299`, `300–999`, `1000+`)
   - `customizationOptions` (INR surcharge per unit)
   - `gstPercent` (3%, 5%, 12%, or 18%)
   - `baseLeadDays` and `weightGrams`

### Path B: Live Web Crawling Fallback (`crawlerService.ts`)
Triggered automatically whenever `CatalogItem` has no match (or when the buyer supplies a custom `referenceUrl`):
1. **Cache Check (`CrawlCache`):** Checks `prisma.crawlCache` for `(category, cleanedQuery, referenceUrl)` within a **24-hour TTL**.
2. **Search Query Normalization (`cleanSearchQuery`):** Strips conversational filler words (`"Need 500 ... within 30 days"`) to isolate core product keywords (e.g., `"running shoes"`).
3. **Exact Search URL Construction (`buildFactoriSearchUrl`):**
   - Primary target: `https://factori.com/search?category_id=&q=<url-encoded+query>` (e.g., `https://factori.com/search?category_id=&q=running+shoes`).
   - Secondary fallback: category search URL, then `https://factori.com/products`.
4. **Scraping Strategy:**
   - **Primary (Firecrawl):** When `FIRECRAWL_API_KEY` is configured, calls `POST https://api.firecrawl.dev/v1/scrape` with `waitFor: 2500` and `onlyMainContent: true` so client-side JS product cards hydrate before capture.
   - **Fallback (`fetch` + `cheerio`):** If Firecrawl is unavailable, fetches raw HTML directly and strips `<script>`, `<style>`, `<header>`, `<nav>`, and `<footer>`.
   - **Chrome Stripping (`stripFactoriChrome`):** Skips Factori's 151-category navigation header (`Clear all` / `Search:` markers) so the extractor focuses directly on product titles, `Ready stock` / `Made to order` badges, and `₹.../ piece` pricing.
5. **Structured Spec & Price Extraction:**
   - Sends the cleaned snippet to **Gemini (`gemini-3.5-flash-lite`)** via `generateStructuredJson` to extract `productTitle`, `estimatedBasePriceInr`, `moqReady`, `moqContract`, `isReadyToShip`, `gstPercent`, `baseLeadDays`, `weightGrams`, `materials`, and `customizationAvailable`.
   - Includes a deterministic regex/category benchmark fallback (`heuristicBenchmark`) that ignores the `₹0.00` cart badge and looks for product prices `>= ₹20`.

### Auto-Persistence Back Into PostgreSQL (`persistCrawledToCatalog`)
After a successful web crawl:
1. **Saves to `CatalogItem`:** Upserts a new SKU record (`slug = crawled-<category>-<title>`) with computed 4-tier volume pricing (`100%`, `88%`, `78%`, `70%` of base price) and `specs.discoveredVia = "web_crawl"`.
   - **Result:** Subsequent customer requests for the same product hit PostgreSQL `CatalogItem` directly without re-crawling!
2. **Saves to `CrawlCache`:** Stores the raw snippet and extracted JSON for 24 hours.

---

## 3. Price, Customization, GST & Upgrade Calculation

Implemented in [quoteEngine.ts](file:///e:/factori/apps/api/src/services/quoteEngine.ts):

1. **Minimum Order Quantity (`MIN_ORDER_QUANTITY = 100`):** Conversation validation (`gatheringAgent.ts`), Zod schemas (`schemas.ts`), UI quantity presets/inputs, and post-quote updates enforce a minimum order quantity of **100 units**.
2. **Volume Tier Unit Price (`pickTierPrice`):**
   - Matches `quantity` (`>= 100`) against `tierPricing` ranges (`100–299`, `300–999`, `1000+`; `1–99` fallback bracket preserved in legacy seed JSON).
   - **Default fallback tiers for crawled items** (derived from base price $B$):
     - `1–99`: $B$
     - `100–299`: $\text{round}(0.88 \times B)$
     - `300–999`: $\text{round}(0.78 \times B)$
     - `1000+`: $\text{round}(0.70 \times B)$
2. **Customization Surcharge (`pickCustomizationRate`):**
   - Matches buyer keywords (`Embroidery`, `Screen Print`, `DTF`, `Laser Engraving`, `Private Label`) against `customizationOptions`.
   - Defaults to `0` if `"plain"` / `"no print"` or no branding is requested.
3. **Manufacturing Mode:**
   - `contract_manufacturing` if `quantity >= 100` or `customizationPerUnitInr > 0`.
   - `ready_stock` otherwise.
4. **Subtotal & GST:**
   $$\text{Subtotal} = (\text{UnitPrice} + \text{CustomizationPerUnit}) \times \text{Quantity}$$
   $$\text{GST} = \text{round}\left(\text{Subtotal} \times \frac{\text{gstPercent}}{100}\right)$$
5. **Next-Tier Upgrade Nudge:**
   - Checks for the next higher volume bracket with a lower unit price and computes `savingsPercent` and `totalSavingsInr` at that bracket's minimum quantity.

---

## 4. Shipping (Freight) & Delivery Timeline Calculation

1. **State-Wise Zone Lookup (`ShippingZone` in PostgreSQL):**
   - Seeded for all **36 Indian States & UTs** from Factori's Bengaluru hub (`seed.ts`):
     - **Karnataka (Hub Local):** `2 days` transit, `₹18/kg`
     - **South Zone** (TN, KL, AP, TS, PY, GA): `3 days` transit, `₹28/kg`
     - **West & Central Zone** (MH, GJ, MP, CG, OD, DD): `4 days` transit, `₹36/kg`
     - **North & East Metro** (DL, HR, UP, RJ, PB, CH, WB, BR, JH, UK): `5 days` transit, `₹44/kg`
     - **Special / Remote Zone** (NE states, J&K, Ladakh, Islands): `7 days` transit, `₹62/kg`
2. **Freight Estimate Formula:**
   $$\text{TotalWeightKg} = \max\left(1, \left\lceil \frac{\text{weightGrams} \times \text{quantity}}{1000} \right\rceil\right)$$
   $$\text{FreightEstimateINR} = \text{round}(\text{TotalWeightKg} \times \text{freightPerKgInr})$$
3. **Total Landed Investment:**
   $$\text{TotalInvestmentINR} = \text{Subtotal} + \text{GST} + \text{FreightEstimateINR}$$
4. **Delivery Timeline & SLA Check:**
   - **Ready Stock (no customization):** `estimatedDeliveryDays = 1 + transitDays` (24-hour hub dispatch + regional transit).
   - **Contract Manufacturing / Custom Branding:** `estimatedDeliveryDays = baseLeadDays + transitDays`.
   - Compares `estimatedDeliveryDays <= requestedDays` (parsed from buyer's `deliveryTimeline`, e.g., `"30 Days"`) to mark `timelineFeasible` (`true` / `false`) and generate the SLA advisory note.
