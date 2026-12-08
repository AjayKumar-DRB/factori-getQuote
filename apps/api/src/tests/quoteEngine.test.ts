import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  computeMissingFields,
  extractFieldsHeuristically,
  runGatheringTurn,
} from "../agents/gatheringAgent.js";
import { presentQuoteAsCmo } from "../agents/cmoPresenter.js";
import { generateQuoteFromDraft } from "../services/quoteEngine.js";
import { buildFactoriSearchUrl, cleanSearchQuery } from "../services/crawlerService.js";
import { localizeHistoryForLanguage } from "../services/translateMessages.js";
import { TRANSLATIONS, type ChatMessage, type QuoteDraft } from "@factori/shared";

const mockDiscoverExternalPrices = vi.fn();
const mockCatalogUpsert = vi.fn();

vi.mock("../lib/llm.js", () => ({
  generateStructuredJson: vi.fn(async ({ fallback }: { fallback: () => unknown }) => ({
    data: fallback(),
    usedAi: false,
  })),
  generateTextWithFallback: vi.fn(async ({ fallback }: { fallback: () => string }) => ({
    text: fallback(),
    usedAi: false,
  })),
}));

vi.mock("../db/client.js", () => ({
  prisma: {
    catalogItem: {
      upsert: (...args: unknown[]) => mockCatalogUpsert(...args),
      findMany: vi.fn(async ({ where }: { where: { category: { equals: string } } }) => {
        const cat = where.category.equals.toLowerCase();
        if (cat === "t shirts") {
          return [
            {
              id: "cat_ts1",
              category: "T Shirts",
              skuName: "220 GSM Combed Cotton Oversized Round Neck T-Shirt",
              slug: "tshirts-220gsm-oversized-cotton",
              sourceUrl: "https://factori.com/products",
              isReadyToShip: true,
              moqReady: 10,
              moqContract: 100,
              basePriceInr: 245,
              tierPricing: [
                { minQty: 1, maxQty: 99, unitPriceInr: 245 },
                { minQty: 100, maxQty: 299, unitPriceInr: 215 },
                { minQty: 300, maxQty: 999, unitPriceInr: 189 },
                { minQty: 1000, maxQty: null, unitPriceInr: 168 },
              ],
              customizationOptions: { "Screen Print": 25, Embroidery: 48 },
              gstPercent: 5,
              baseLeadDays: 10,
              weightGrams: 260,
              specs: { fabric: "100% Super Combed Ring-Spun Cotton (220 GSM)" },
            },
          ];
        }
        if (cat === "laptop bags") {
          return [
            {
              id: "cat_lb1",
              category: "Laptop Bags",
              skuName: "Water-Resistant 15.6-inch Executive Laptop Backpack (USB Port)",
              slug: "laptop-bags-executive-15inch",
              sourceUrl: "https://factori.com/products",
              isReadyToShip: true,
              moqReady: 10,
              moqContract: 100,
              basePriceInr: 680,
              tierPricing: [
                { minQty: 1, maxQty: 99, unitPriceInr: 680 },
                { minQty: 100, maxQty: 299, unitPriceInr: 590 },
                { minQty: 300, maxQty: 999, unitPriceInr: 525 },
                { minQty: 1000, maxQty: null, unitPriceInr: 470 },
              ],
              customizationOptions: { Embroidery: 40 },
              gstPercent: 18,
              baseLeadDays: 10,
              weightGrams: 780,
              specs: { material: "1680D Ballistic Nylon + Padded Laptop Sleeve" },
            },
          ];
        }
        return [];
      }),
    },
    shippingZone: {
      findUnique: vi.fn(async () => ({
        state: "Karnataka",
        zoneName: "Hub Local",
        transitDays: 2,
        freightPerKgInr: 18,
      })),
    },
    crawlCache: {
      findUnique: vi.fn(async () => null),
      upsert: vi.fn(async () => ({})),
    },
  },
}));

vi.mock("../services/crawlerService.js", async () => {
  const actual = await vi.importActual<typeof import("../services/crawlerService.js")>(
    "../services/crawlerService.js",
  );
  return {
    ...actual,
    discoverExternalPrices: (...args: unknown[]) => mockDiscoverExternalPrices(...args),
  };
});

function baseDraft(overrides: Partial<QuoteDraft> = {}): QuoteDraft {
  return {
    preferredLanguage: "English",
    phoneCountryCode: "+91",
    agreedToTerms: true,
    subscribeUpdates: true,
    ...overrides,
  };
}

describe("Factori AI Quotation Assistant — All 7 Required Scenarios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDiscoverExternalPrices.mockResolvedValue({
      found: true,
      searchUrl: "https://factori.com/search?category_id=&q=leather+laptop+bags",
      sourceNotes: "Retrieved 2 comparable external listings.",
      listings: [
        {
          title: "Genuine Leather Executive Laptop Bag 15.6\"",
          priceInr: 1650,
          currency: "INR",
          sourceName: "factori.com",
          url: "https://factori.com/products/leather-laptop-bag-1",
          retrievedAt: "2026-12-08",
        },
        {
          title: "Handcrafted Full-Grain Leather Messenger Briefcase",
          priceInr: 2150,
          currency: "INR",
          sourceName: "marketplace.example.in",
          url: "https://marketplace.example.in/leather-briefcase",
          retrievedAt: "2026-12-08",
        },
      ],
    });
  });

  it("Scenario 1: Successful DB quotation extracts 5+ fields, matches cotton T-shirt, asks only missing customer info", async () => {
    const turn1 = await runGatheringTurn({
      message:
        "I need 500 cotton T-shirts for employee uniforms. I need delivery to Bangalore by January 15.",
      currentDraft: baseDraft(),
      history: [],
    });

    expect(turn1.updatedDraft.category).toBe("T Shirts");
    expect(turn1.updatedDraft.product?.toLowerCase()).toContain("cotton");
    expect(turn1.updatedDraft.purposeOfProcurement).toBe("Corporate");
    expect(turn1.updatedDraft.quantity).toBe(500);
    expect(turn1.updatedDraft.city).toBe("Bengaluru");
    expect(turn1.updatedDraft.state).toBe("Karnataka");
    expect(turn1.updatedDraft.deliveryTimeline).toMatch(/january 15/i);
    expect(turn1.missingFields).toEqual(["name", "email", "phone"]);

    const turn2 = await runGatheringTurn({
      message: "Ajay, ajaykumar@gmail.com, 7904880709",
      currentDraft: turn1.updatedDraft,
      history: [],
    });
    expect(turn2.readyToGenerate).toBe(true);

    const { quote } = await generateQuoteFromDraft(turn2.updatedDraft);
    expect(quote.pricingStatus).toBe("catalogue_estimate");
    expect(quote.source).toBe("internal_db");
    expect(quote.unitPriceInr).toBe(189);
    expect(quote.subtotalInr).toBe(189 * 500);
  });

  it("Scenario 2: Incomplete info ('I need some bags.') asks bag type and collects progressively without repeating", async () => {
    const turn1 = await runGatheringTurn({
      message: "I need some bags.",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(turn1.updatedDraft.pendingAmbiguity?.reason).toBe("ambiguous_bags");
    expect(turn1.assistantReply).toContain("What type of bag");

    const turn2 = await runGatheringTurn({
      message: "Tote Bags",
      currentDraft: turn1.updatedDraft,
      history: [],
      draftPatch: { category: "Tote Bags" },
    });
    expect(turn2.updatedDraft.category).toBe("Tote Bags");
    expect(turn2.updatedDraft.pendingAmbiguity).toBeNull();
    expect(turn2.quickControl?.type).toBe("quantity_chips");
  });

  it("Scenario 3: External web pricing rejects nylon DB mismatch for 'leather laptop bags', returns indicative range, never writes to CatalogItem", async () => {
    const { quote, statusEvents } = await generateQuoteFromDraft(
      baseDraft({
        name: "Priya",
        email: "priya@corp.in",
        phone: "9876543210",
        category: "Laptop Bags",
        product: "leather laptop bags",
        purposeOfProcurement: "Corporate",
        quantity: 300,
        deliveryTimeline: "30 Days",
        state: "Karnataka",
        city: "Bengaluru",
      }),
    );

    expect(quote.pricingStatus).toBe("indicative_web_estimate");
    expect(quote.source).toBe("external_web");
    expect(quote.priceRangeInr).toEqual({ min: 1650, max: 2150 });
    expect(quote.totalRangeInr).toEqual({ min: 1650 * 300, max: 2150 * 300 });
    expect(quote.externalReferences.length).toBe(2);
    expect(mockCatalogUpsert).not.toHaveBeenCalled();
    expect(statusEvents.some((e) => e.includes("external product listings"))).toBe(true);
  });

  it("Scenario 4: Price unavailable returns price_unavailable with null pricing and zero fabrication", async () => {
    mockDiscoverExternalPrices.mockResolvedValueOnce({
      found: false,
      listings: [],
      searchUrl: "https://factori.com/search?category_id=&q=custom+brass+widget",
      sourceNotes: "No reliable matching price found.",
    });

    const { quote } = await generateQuoteFromDraft(
      baseDraft({
        name: "Kiran",
        email: "kiran@corp.in",
        phone: "9876543210",
        category: "Showpieces",
        product: "custom sculpted brass widget",
        purposeOfProcurement: "Corporate",
        quantity: 250,
        deliveryTimeline: "45 Days",
        state: "Maharashtra",
        city: "Mumbai",
      }),
    );

    expect(quote.pricingStatus).toBe("price_unavailable");
    expect(quote.source).toBe("unavailable");
    expect(quote.unitPriceInr).toBeNull();
    expect(quote.subtotalInr).toBeNull();
    expect(quote.totalInvestmentInr).toBeNull();
  });

  it("Scenario 5: Mid-conversation language switch to Tamil & Hindi preserves user messages & fields and translates assistant history", async () => {
    const turn1 = await runGatheringTurn({
      message: "I need 500 cotton T-shirts.",
      currentDraft: baseDraft(),
      history: [],
    });

    const initialHistory: ChatMessage[] = [
      {
        id: "u1",
        role: "user",
        content: "I need 500 cotton T-shirts.",
        createdAt: "2026-12-08T10:00:00Z",
        modality: "chat",
      },
      {
        id: "a1",
        role: "assistant",
        content: turn1.assistantReply,
        createdAt: "2026-12-08T10:00:01Z",
        modality: "chat",
        localizationKey: turn1.localizationKey,
        localizationParams: turn1.localizationParams,
      },
    ];

    const turn2 = await runGatheringTurn({
      message: "Please change the language to Tamil.",
      currentDraft: turn1.updatedDraft,
      history: initialHistory,
    });

    expect(turn2.updatedDraft.preferredLanguage).toBe("Tamil");
    expect(turn2.updatedDraft.quantity).toBe(500);
    expect(turn2.updatedDraft.category).toBe("T Shirts");
    expect(turn2.assistantReply).toContain("தமிழ");

    const localizedToTamil = await localizeHistoryForLanguage(initialHistory, "Tamil");
    expect(localizedToTamil[0].content).toBe("I need 500 cotton T-shirts.");
    expect(localizedToTamil[1].content).toBe(TRANSLATIONS.Tamil.prompts.askPurpose);

    const localizedToHindi = await localizeHistoryForLanguage(initialHistory, "Hindi");
    expect(localizedToHindi[0].content).toBe("I need 500 cotton T-shirts.");
    expect(localizedToHindi[1].content).toBe(TRANSLATIONS.Hindi.prompts.askPurpose);
  });

  it("Scenario 6 & 7: Chat-to-Voice shares state and Voice confirms ambiguous spoken quantity before locking", async () => {
    // Chat turn
    const chatTurn = await runGatheringTurn({
      message: "I need cotton T-shirts for Corporate event in Bengaluru",
      currentDraft: baseDraft(),
      history: [],
      modality: "chat",
    });
    expect(chatTurn.updatedDraft.category).toBe("T Shirts");
    expect(chatTurn.updatedDraft.city).toBe("Bengaluru");

    // Switch to Voice with ambiguous spoken quantity
    const voiceAmbiguous = await runGatheringTurn({
      message: "Around 500 or 1500 pieces",
      currentDraft: chatTurn.updatedDraft,
      history: [],
      modality: "voice",
    });
    expect(voiceAmbiguous.updatedDraft.quantity).toBeUndefined();
    expect(voiceAmbiguous.updatedDraft.pendingAmbiguity?.field).toBe("quantity");
    expect(voiceAmbiguous.updatedDraft.pendingAmbiguity?.options).toEqual(["500", "1500"]);

    // Clarify quantity via Voice
    const voiceConfirmed = await runGatheringTurn({
      message: "500",
      currentDraft: voiceAmbiguous.updatedDraft,
      history: [],
      modality: "voice",
    });
    expect(voiceConfirmed.updatedDraft.quantity).toBe(500);
    expect(voiceConfirmed.updatedDraft.pendingAmbiguity).toBeNull();
    expect(voiceConfirmed.updatedDraft.city).toBe("Bengaluru");
  });

  it("Validates Factori search URL helper & 11-field completeness", () => {
    const cleaned = cleanSearchQuery("Need 500 running shoes within 30 days", "Shoes");
    expect(cleaned).toBe("running shoes");
    expect(buildFactoriSearchUrl("https://factori.com", cleaned)).toBe(
      "https://factori.com/search?category_id=&q=running+shoes",
    );

    const missing = computeMissingFields(
      baseDraft({
        name: "Ajay",
        email: "ajay@factori.com",
        phone: "7904880709",
        category: "T Shirts",
        product: "cotton T-shirt",
        purposeOfProcurement: "Corporate",
        quantity: 500,
        deliveryTimeline: "by January 15",
        state: "Karnataka",
        city: "Bengaluru",
      }),
    );
    expect(missing).toHaveLength(0);
  });

  it("Edit requirements recalculates pricing while preserving prior fields, and representative handoff stays honest", async () => {
    const originalDraft = baseDraft({
      name: "Ajay",
      email: "ajay@factori.com",
      phone: "7904880709",
      category: "T Shirts",
      product: "cotton T-shirt",
      purposeOfProcurement: "Corporate",
      quantity: 500,
      deliveryTimeline: "by January 15",
      state: "Karnataka",
      city: "Bengaluru",
    });

    const first = await generateQuoteFromDraft(originalDraft);
    expect(first.quote.unitPriceInr).toBe(189);
    expect(first.quote.subtotalInr).toBe(189 * 500);

    // Edit requirements: update quantity to 1000 without losing any other field
    const editedDraft = { ...originalDraft, quantity: 1000 };
    const updated = await generateQuoteFromDraft(editedDraft);
    expect(updated.quote.unitPriceInr).toBe(168);
    expect(updated.quote.subtotalInr).toBe(168 * 1000);
    expect(editedDraft.city).toBe("Bengaluru");
    expect(editedDraft.name).toBe("Ajay");

    // Honest representative handoff strings never claim automatic assignment
    expect(TRANSLATIONS.English.estimate.representativeStatusHonest.toLowerCase()).toContain(
      "awaiting crm integration",
    );
    expect(TRANSLATIONS.Tamil.estimate.representativeStatusHonest).toContain("CRM");
    expect(TRANSLATIONS.Hindi.estimate.representativeStatusHonest).toContain("CRM");
  });

  it("Auto-identifies category from product descriptions and skips category selection step", async () => {
    const shortsTurn = await runGatheringTurn({
      message: "I want to buy 500 black shorts",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(shortsTurn.updatedDraft.category).toBe("Shorts");
    expect(shortsTurn.updatedDraft.product?.toLowerCase()).toContain("black shorts");
    expect(shortsTurn.updatedDraft.quantity).toBe(500);
    expect(shortsTurn.missingFields).not.toContain("category");
    expect(shortsTurn.quickControl?.field).toBe("purposeOfProcurement");

    const poloTurn = await runGatheringTurn({
      message: "200 polo T-shirts",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(poloTurn.updatedDraft.category).toBe("T Shirts");
    expect(poloTurn.updatedDraft.quantity).toBe(200);
    expect(poloTurn.missingFields).not.toContain("category");
    expect(poloTurn.quickControl?.field).toBe("purposeOfProcurement");

    const shoesTurn = await runGatheringTurn({
      message: "100 running shoes",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(shoesTurn.updatedDraft.category).toBe("Shoes");
    expect(shoesTurn.updatedDraft.quantity).toBe(100);
    expect(shoesTurn.missingFields).not.toContain("category");
    expect(shoesTurn.quickControl?.field).toBe("purposeOfProcurement");

    const glovesTurn = await runGatheringTurn({
      message: "785 blue gloves to be delivered by december 25 to chennai",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(glovesTurn.updatedDraft.category).toBe("Microfiber Gloves");
    expect(glovesTurn.updatedDraft.product?.toLowerCase()).toContain("blue gloves");
    expect(glovesTurn.updatedDraft.quantity).toBe(785);
    expect(glovesTurn.updatedDraft.city).toBe("Chennai");
    expect(glovesTurn.updatedDraft.state).toBe("Tamil Nadu");
    expect(glovesTurn.updatedDraft.deliveryTimeline).toMatch(/december 25/i);
    expect(glovesTurn.missingFields).not.toContain("category");
    expect(glovesTurn.quickControl?.field).toBe("purposeOfProcurement");
  });

  it("Does not infer customer name from State & City selection ('Delivery to Leh, Ladakh')", async () => {
    const turn = await runGatheringTurn({
      message: "Delivery to Leh, Ladakh",
      currentDraft: baseDraft({
        category: "Tote Bags",
        product: "tote bags",
        quantity: 100,
        purposeOfProcurement: "Personal",
        deliveryTimeline: "10 Days",
      }),
      history: [],
      draftPatch: { state: "Ladakh", city: "Leh" },
    });
    expect(turn.updatedDraft.state).toBe("Ladakh");
    expect(turn.updatedDraft.city).toBe("Leh");
    expect(turn.updatedDraft.name).toBeUndefined();
    expect(turn.missingFields).toContain("name");
    expect(turn.quickControl?.type).toBe("contact_form");
  });

  it("Enforces minimum order quantity of 100 units across extraction, presets, and validation", async () => {
    const lowTurn = await runGatheringTurn({
      message: "I need 50 tote bags",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(lowTurn.updatedDraft.category).toBe("Tote Bags");
    expect(lowTurn.updatedDraft.quantity).toBeUndefined();
    expect(lowTurn.missingFields).toContain("quantity");
    expect(lowTurn.localizationKey).toBe("askInvalidQuantity");
    expect(lowTurn.assistantReply).toContain("100");
    expect(lowTurn.quickControl?.type).toBe("quantity_chips");
    expect(lowTurn.quickControl?.options?.[0]).toBe("100");

    const okTurn = await runGatheringTurn({
      message: "100 units",
      currentDraft: lowTurn.updatedDraft,
      history: [],
      draftPatch: { quantity: 100 },
    });
    expect(okTurn.updatedDraft.quantity).toBe(100);
    expect(okTurn.missingFields).not.toContain("quantity");
  });

  it("Never assigns unlabelled phrases, places, or items to customer name unless explicitly introduced or at contact step", async () => {
    const t1 = await runGatheringTurn({
      message: "Office hoodies",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(t1.updatedDraft.category).toBe("Hoodies");
    expect(t1.updatedDraft.purposeOfProcurement).toBe("Corporate");
    expect(t1.updatedDraft.name).toBeUndefined();

    const t2 = await runGatheringTurn({
      message: "Delivery to Jaipur, Rajasthan",
      currentDraft: baseDraft({
        category: "Hoodies",
        product: "cotton hoodies",
        quantity: 200,
        purposeOfProcurement: "Corporate",
        deliveryTimeline: "20 Days",
      }),
      history: [],
    });
    expect(t2.updatedDraft.city).toBe("Jaipur");
    expect(t2.updatedDraft.state).toBe("Rajasthan");
    expect(t2.updatedDraft.name).toBeUndefined();
    expect(t2.quickControl?.type).toBe("contact_form");

    // Explicit name introduction earlier in chat IS allowed when disjoint from place/item
    const explicitTurn = await runGatheringTurn({
      message: "My name is Vikram, I need 150 hoodies",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(explicitTurn.updatedDraft.name).toBe("Vikram");
    expect(explicitTurn.updatedDraft.category).toBe("Hoodies");
    expect(explicitTurn.updatedDraft.quantity).toBe(150);

    // "I am looking..." must NOT assign name
    const falseIntroTurn = await runGatheringTurn({
      message: "I am interested in buying 150 notebooks",
      currentDraft: baseDraft(),
      history: [],
    });
    expect(falseIntroTurn.updatedDraft.name).toBeUndefined();
  });

  it("Post-quote Edit Requirements updates quantity/location/product without explicit 'change' keyword", async () => {
    const existingDraft = baseDraft({
      name: "Ajay",
      email: "ajay@factori.com",
      phone: "7904880709",
      category: "T Shirts",
      product: "cotton T-shirt",
      purposeOfProcurement: "Corporate",
      quantity: 500,
      deliveryTimeline: "20 Days",
      state: "Karnataka",
      city: "Bengaluru",
    });

    const { patch: qtyPatch } = extractFieldsHeuristically(
      "i want 1000 products",
      existingDraft,
      undefined,
      { allowUnlabelledName: false, forceEditMode: true },
    );
    expect(qtyPatch.quantity).toBe(1000);
    expect(qtyPatch.product).toBeUndefined();
    expect(qtyPatch.name).toBeUndefined();

    const updatedQuote = await generateQuoteFromDraft({ ...existingDraft, ...qtyPatch });
    expect(updatedQuote.quote.quantity).toBe(1000);
    expect(updatedQuote.quote.unitPriceInr).toBe(168);

    const { patch: locPatch } = extractFieldsHeuristically(
      "deliver to Mumbai",
      existingDraft,
      undefined,
      { allowUnlabelledName: false, forceEditMode: true },
    );
    expect(locPatch.city).toBe("Mumbai");
    expect(locPatch.state).toBe("Maharashtra");
    expect(locPatch.product).toBeUndefined();
    expect(locPatch.name).toBeUndefined();
  });
});
