import {
  type GeneratedQuote,
  type QuoteDraft,
  type TierUpgradeSuggestionSchema,
} from "@factori/shared";
import { prisma } from "../db/client.js";
import { discoverExternalPrices } from "./crawlerService.js";
import type { z } from "zod";

interface TierRule {
  minQty: number;
  maxQty: number | null;
  unitPriceInr: number;
}

export interface QuoteGenerationResult {
  quote: GeneratedQuote;
  statusEvents: string[];
}

const MATERIAL_TOKENS = [
  "leather",
  "faux leather",
  "cotton",
  "nylon",
  "polyester",
  "canvas",
  "jute",
  "brass",
  "terracotta",
  "steel",
  "ceramic",
  "glass",
  "wood",
];

function parseTimelineDays(timeline?: string): number | null {
  if (!timeline) return 30;
  const dayNum = timeline.match(/\b(\d{1,3})\s*days?\b/i);
  if (dayNum) return Number(dayNum[1]);
  // Parse explicit calendar date like "by January 15"
  const cleaned = timeline.replace(/^(?:by|before|on|until)\s+/i, "").trim();
  const now = new Date();
  let parsed = Date.parse(`${cleaned} ${now.getFullYear()}`);
  if (Number.isNaN(parsed)) parsed = Date.parse(cleaned);
  if (!Number.isNaN(parsed)) {
    let diffDays = Math.ceil((parsed - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      // Next year occurrence
      const nextYear = Date.parse(`${cleaned} ${now.getFullYear() + 1}`);
      if (!Number.isNaN(nextYear)) {
        diffDays = Math.ceil((nextYear - now.getTime()) / (1000 * 60 * 60 * 24));
      }
    }
    return Math.max(1, diffDays);
  }
  return null;
}

function pickTierPrice(tiers: TierRule[], quantity: number): {
  unitPriceInr: number;
  nextTier?: z.infer<typeof TierUpgradeSuggestionSchema>;
} {
  const sorted = [...tiers].sort((a, b) => a.minQty - b.minQty);
  let matched = sorted[0];
  for (const t of sorted) {
    if (quantity >= t.minQty && (t.maxQty === null || quantity <= t.maxQty)) {
      matched = t;
    }
  }

  const next = sorted.find((t) => t.minQty > quantity && t.unitPriceInr < matched.unitPriceInr);
  if (!next) {
    return { unitPriceInr: matched.unitPriceInr };
  }

  const savingsPerUnit = matched.unitPriceInr - next.unitPriceInr;
  const savingsPercent = Math.round((savingsPerUnit / matched.unitPriceInr) * 100);
  const totalSavingsInr = Math.round(savingsPerUnit * next.minQty);

  return {
    unitPriceInr: matched.unitPriceInr,
    nextTier: {
      targetQuantity: next.minQty,
      newUnitPriceInr: next.unitPriceInr,
      savingsPercent,
      totalSavingsInr,
      message: `Increase quantity from ${quantity} to ${next.minQty} units to unlock ₹${next.unitPriceInr}/unit (${savingsPercent}% tier discount).`,
    },
  };
}

function pickCustomizationRate(
  options: Record<string, number>,
  requested?: string,
  requirementText?: string,
): number {
  const combined = `${requested ?? ""} ${requirementText ?? ""}`.toLowerCase();
  if (!combined.trim() || /\bno\s*print|\bplain|\bblank/i.test(combined)) {
    return 0;
  }
  for (const [label, rate] of Object.entries(options)) {
    const keyWord = label.toLowerCase().split(" ")[0];
    if (combined.includes(label.toLowerCase()) || combined.includes(keyWord)) {
      return Number(rate) || 0;
    }
  }
  return 0;
}

function isAcceptableCatalogMatch(
  requestedProduct: string,
  candidateSkuName: string,
  candidateSpecs: unknown,
): boolean {
  const reqLower = requestedProduct.toLowerCase();
  const candText = `${candidateSkuName} ${JSON.stringify(candidateSpecs ?? {})}`.toLowerCase();

  // Check explicit material constraint (e.g., "leather laptop bags" must NOT match "Ballistic Nylon")
  for (const mat of MATERIAL_TOKENS) {
    if (reqLower.includes(mat) && !candText.includes(mat)) {
      return false;
    }
  }
  return true;
}

function generateQuoteRef(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `FAC-Q-${new Date().getFullYear()}-${num}`;
}

export async function generateQuoteFromDraft(draft: QuoteDraft): Promise<QuoteGenerationResult> {
  const statusEvents: string[] = [];
  const category = draft.category || "T Shirts";
  const product = draft.product || draft.requirementDetails || category;
  const quantity = Math.max(1, draft.quantity || 1);
  const quoteRef = generateQuoteRef();

  statusEvents.push(`Searching internal PostgreSQL catalogue for "${product}" (${category})...`);

  // Source A: Always search internal PostgreSQL CatalogItem first
  const dbCandidates = draft.referenceUrl
    ? []
    : await prisma.catalogItem.findMany({
        where: { category: { equals: category, mode: "insensitive" } },
      });

  const acceptable = dbCandidates.filter((c) =>
    isAcceptableCatalogMatch(product, c.skuName, c.specs),
  );

  let matchedItem = acceptable[0];
  if (acceptable.length > 1) {
    const words = product.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    let bestScore = -1;
    for (const candidate of acceptable) {
      const hay = `${candidate.skuName} ${JSON.stringify(candidate.specs)}`.toLowerCase();
      const score = words.reduce((acc, w) => (hay.includes(w) ? acc + 1 : acc), 0);
      if (score > bestScore) {
        bestScore = score;
        matchedItem = candidate;
      }
    }
  }

  // Lookup ShippingZone transit days if configured in DB
  const zone = draft.state
    ? await prisma.shippingZone.findUnique({ where: { state: draft.state } })
    : null;
  const transitDays = zone?.transitDays ?? 4;
  const requestedDays = parseTimelineDays(draft.deliveryTimeline);

  if (matchedItem) {
    // -------------------------------------------------------------------------
    // Source A: Verified Internal Catalogue Estimate
    // -------------------------------------------------------------------------
    statusEvents.push(`Matched internal catalogue SKU: ${matchedItem.skuName}`);

    const tiers = matchedItem.tierPricing as unknown as TierRule[];
    const customizationOptions = matchedItem.customizationOptions as unknown as Record<string, number>;
    const { unitPriceInr, nextTier } = pickTierPrice(tiers, quantity);
    const customizationPerUnitInr = pickCustomizationRate(
      customizationOptions,
      draft.customizationType,
      draft.requirementDetails,
    );

    const manufacturingMode: GeneratedQuote["manufacturingMode"] =
      quantity >= 100 || customizationPerUnitInr > 0 ? "contract_manufacturing" : "ready_stock";

    const productSubtotal = unitPriceInr * quantity;
    const customizationSubtotal = customizationPerUnitInr * quantity;
    const subtotalInr = productSubtotal + customizationSubtotal;

    // Show configured taxes/freight separately using existing DB rules
    const gstPercent = matchedItem.gstPercent;
    const gstAmountInr = Math.round(subtotalInr * (gstPercent / 100));
    const totalKg = Math.max(1, Math.ceil((matchedItem.weightGrams * quantity) / 1000));
    const freightEstimateInr = zone ? Math.round(totalKg * zone.freightPerKgInr) : null;
    const totalInvestmentInr = subtotalInr + gstAmountInr + (freightEstimateInr ?? 0);

    const estimatedDeliveryDays =
      manufacturingMode === "ready_stock" && customizationPerUnitInr === 0
        ? 1 + transitDays
        : matchedItem.baseLeadDays + transitDays;

    const timelineFeasible =
      requestedDays === null ? true : estimatedDeliveryDays <= requestedDays;
    const timelineNote =
      requestedDays === null
        ? `Estimated delivery in ~${estimatedDeliveryDays} days (${transitDays}d transit to ${draft.city || draft.state}).`
        : timelineFeasible
          ? `On-track: estimated ${estimatedDeliveryDays} days fits your requested timeline (${draft.deliveryTimeline}).`
          : `Tight SLA: estimated ${estimatedDeliveryDays} days exceeds your target (${draft.deliveryTimeline}); express dispatch recommended.`;

    const lineItems: GeneratedQuote["lineItems"] = [
      {
        label: `${matchedItem.skuName}`,
        quantity,
        unitPriceInr,
        totalInr: productSubtotal,
      },
    ];
    if (customizationPerUnitInr > 0) {
      lineItems.push({
        label: `Customization (${draft.customizationType || "Branding"})`,
        quantity,
        unitPriceInr: customizationPerUnitInr,
        totalInr: customizationSubtotal,
      });
    }

    const quote: GeneratedQuote = {
      quoteRef,
      pricingStatus: "catalogue_estimate",
      source: "internal_db",
      currency: "INR",
      sourceUrl: matchedItem.sourceUrl ?? undefined,
      sourceNotes: "Internal Factori database catalogue pricing (estimate pending final confirmation).",
      skuMatched: matchedItem.skuName,
      category,
      product,
      quantity,
      manufacturingMode,
      unitPriceInr,
      priceRangeInr: null,
      customizationPerUnitInr,
      subtotalInr,
      totalRangeInr: null,
      gstPercent,
      gstAmountInr,
      freightEstimateInr,
      totalInvestmentInr,
      estimatedDeliveryDays,
      timelineFeasible,
      timelineNote,
      samplingAvailable: quantity >= 100,
      samplingLeadDays: 7,
      lineItems,
      externalReferences: [],
      tierUpgrade: nextTier,
      cmoHighlights: [
        "Catalogue pricing sourced directly from internal Factori database",
        "GST input credit invoice & shortfall refund guarantee upon order confirmation",
      ],
    };

    statusEvents.push(`Catalogue estimate ${quoteRef}: ₹${subtotalInr.toLocaleString("en-IN")} subtotal.`);
    return { quote, statusEvents };
  }

  // ---------------------------------------------------------------------------
  // Source B: External Web Discovery (ONLY when no acceptable DB match exists)
  // ---------------------------------------------------------------------------
  statusEvents.push(
    `No suitable internal catalogue match for "${product}". Searching external product listings...`,
  );

  const external = await discoverExternalPrices({
    category,
    productQuery: product,
    referenceUrl: draft.referenceUrl,
  });

  if (external.found && external.listings.length > 0) {
    const prices = external.listings
      .map((l) => l.priceInr)
      .filter((p): p is number => typeof p === "number" && p > 0);
    const minUnit = Math.min(...prices);
    const maxUnit = Math.max(...prices);
    const minTotal = minUnit * quantity;
    const maxTotal = maxUnit * quantity;

    statusEvents.push(
      `Found ${external.listings.length} external listing(s): indicative ₹${minUnit}–₹${maxUnit}/unit.`,
    );

    const quote: GeneratedQuote = {
      quoteRef,
      pricingStatus: "indicative_web_estimate",
      source: "external_web",
      currency: "INR",
      sourceUrl: external.searchUrl,
      sourceNotes: external.sourceNotes,
      skuMatched: external.listings[0].title,
      category,
      product,
      quantity,
      manufacturingMode: quantity >= 100 ? "contract_manufacturing" : "ready_stock",
      unitPriceInr: minUnit === maxUnit ? minUnit : null,
      priceRangeInr: { min: minUnit, max: maxUnit },
      customizationPerUnitInr: 0,
      subtotalInr: minTotal === maxTotal ? minTotal : null,
      totalRangeInr: { min: minTotal, max: maxTotal },
      gstPercent: null,
      gstAmountInr: null,
      freightEstimateInr: null,
      totalInvestmentInr: null,
      estimatedDeliveryDays: null,
      timelineFeasible: null,
      timelineNote: `Target delivery: ${draft.deliveryTimeline || "To be confirmed"} (${draft.city}, ${draft.state}). Lead time verified upon factory quote.`,
      samplingAvailable: quantity >= 100,
      samplingLeadDays: 7,
      lineItems: external.listings.slice(0, 3).map((ref) => ({
        label: `${ref.title} (${ref.sourceName})`,
        quantity,
        unitPriceInr: ref.priceInr,
        totalInr: ref.priceInr ? ref.priceInr * quantity : null,
      })),
      externalReferences: external.listings,
      cmoHighlights: [
        "Indicative market reference only — requires Factori factory verification",
        "Scraped listings are kept separate from Factori's verified internal catalogue",
      ],
    };

    return { quote, statusEvents };
  }

  // ---------------------------------------------------------------------------
  // Source C: Price Unavailable (Never fabricate prices)
  // ---------------------------------------------------------------------------
  statusEvents.push("No reliable price found in internal catalogue or external listings.");

  const quote: GeneratedQuote = {
    quoteRef,
    pricingStatus: "price_unavailable",
    source: "unavailable",
    currency: "INR",
    sourceUrl: external.searchUrl,
    sourceNotes: external.sourceNotes,
    skuMatched: null,
    category,
    product,
    quantity,
    manufacturingMode: "pending_review",
    unitPriceInr: null,
    priceRangeInr: null,
    customizationPerUnitInr: 0,
    subtotalInr: null,
    totalRangeInr: null,
    gstPercent: null,
    gstAmountInr: null,
    freightEstimateInr: null,
    totalInvestmentInr: null,
    estimatedDeliveryDays: null,
    timelineFeasible: null,
    timelineNote: `Requested delivery: ${draft.deliveryTimeline || "TBD"} to ${draft.city}, ${draft.state}.`,
    samplingAvailable: quantity >= 100,
    samplingLeadDays: 7,
    lineItems: [],
    externalReferences: [],
    cmoHighlights: [
      "No numerical estimate fabricated — sourcing team will provide exact factory pricing",
    ],
  };

  return { quote, statusEvents };
}
