import {
  DELIVERY_TIMELINES,
  FACTORI_CATEGORIES,
  INDIAN_STATES,
  INDIAN_STATES_AND_CITIES,
  MIN_ORDER_QUANTITY,
  PROCUREMENT_PURPOSES,
  TRANSLATIONS,
  renderLocalizedPrompt,
  type ChatMessage,
  type InputModality,
  type PendingAmbiguity,
  type QuickControl,
  type QuoteDraft,
  type SupportedLanguage,
} from "@factori/shared";
import { generateStructuredJson } from "../lib/llm.js";
import { buildSlotExtractorSystemPrompt } from "./instructions.js";

export interface GatheringResult {
  updatedDraft: QuoteDraft;
  missingFields: string[];
  readyToGenerate: boolean;
  assistantReply: string;
  localizationKey?: string;
  localizationParams?: Record<string, string | number>;
  quickControl?: QuickControl;
  languageChangedTo?: SupportedLanguage;
}

type FocusStep =
  | "ambiguity"
  | "validation"
  | "category"
  | "product"
  | "quantity"
  | "purposeOfProcurement"
  | "deliveryTimeline"
  | "location"
  | "contact";

// All 11 required business fields
const REQUIRED_FIELDS: Array<keyof QuoteDraft> = [
  "category",
  "product",
  "quantity",
  "purposeOfProcurement",
  "deliveryTimeline",
  "state",
  "city",
  "name",
  "email",
  "phone",
  "preferredLanguage",
];

export function computeMissingFields(draft: QuoteDraft): string[] {
  const missing: string[] = [];
  for (const field of REQUIRED_FIELDS) {
    const val = draft[field];
    if (
      val === undefined ||
      val === null ||
      val === "" ||
      (field === "quantity" && typeof val === "number" && val < MIN_ORDER_QUANTITY)
    ) {
      missing.push(field);
    }
  }
  return missing;
}

export function detectLanguageSwitchRequest(message: string): SupportedLanguage | undefined {
  const lower = message.toLowerCase();
  const wantsSwitch =
    /\b(switch|change|speak|talk|reply|respond|translate|use|prefer|continue|convert)\b/i.test(
      lower,
    ) || /தமிழ்|हिंदी|हिन्दी|lang/i.test(message);

  if (!wantsSwitch && !/^(english|tamil|hindi|தமிழ்|हिन्दी|हिंदी)$/i.test(message.trim())) {
    return undefined;
  }

  if (/\btamil\b|தமிழ்/i.test(message)) return "Tamil";
  if (/\bhindi\b|हिंदी|हिन्दी/i.test(message)) return "Hindi";
  if (/\benglish\b/i.test(message)) return "English";
  return undefined;
}

function validateContactAndQuantity(message: string): {
  validationError?: "askInvalidEmail" | "askInvalidPhone" | "askInvalidQuantity";
} {
  const trimmed = message.trim();
  // Detect explicit malformed email attempt
  if (/\bemail\b/i.test(trimmed) && trimmed.includes("@") && !/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(trimmed)) {
    return { validationError: "askInvalidEmail" };
  }
  // Detect standalone invalid email-like string
  if (/\S+@\S+/.test(trimmed) && !/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(trimmed)) {
    return { validationError: "askInvalidEmail" };
  }
  // Detect explicit invalid phone attempt (e.g. "phone 12345")
  const explicitPhone = trimmed.match(/(?:phone|mobile|number|ph)\s*[:\-]?\s*([0-9+\-\s]{4,16})/i);
  if (explicitPhone) {
    const digits = explicitPhone[1].replace(/\D/g, "");
    const normalized = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
    if (normalized.length !== 10) {
      return { validationError: "askInvalidPhone" };
    }
  }
  // Detect explicit invalid quantity (negative, 0, or below minimum order quantity 100)
  const explicitQtyAttempt = trimmed.match(/(?:qty|quantity|units|pcs|pieces)\s*[:\-]?\s*(-?\d+)\b/i);
  if (explicitQtyAttempt && Number(explicitQtyAttempt[1]) < MIN_ORDER_QUANTITY) {
    return { validationError: "askInvalidQuantity" };
  }
  if (/^\s*-\d+\s*$/.test(trimmed)) {
    return { validationError: "askInvalidQuantity" };
  }
  return {};
}

function detectVoiceAmbiguity(
  message: string,
  modality: InputModality,
  currentDraft: QuoteDraft,
  extractedQty?: number,
): PendingAmbiguity | undefined {
  if (modality !== "voice") return undefined;

  // Scenario 7: explicit ambiguous spoken numbers like "500 or 1500", "500/1500", or uncertain ASR
  const choiceMatch = message.match(/\b(\d{2,5})\s*(?:or|\/|maybe|roughly)\s*(\d{2,5})\b/i);
  if (choiceMatch) {
    return {
      field: "quantity",
      candidateValue: choiceMatch[1],
      reason: "ambiguous_spoken_quantity",
      options: [choiceMatch[1], choiceMatch[2]],
    };
  }

  // Flag ambiguous spoken 500 vs 1500 / 100 vs 1000 when user says "around" / "uncertain"
  if (
    extractedQty &&
    /\b(around|approx|uncertain|think|maybe|hundred|thousand)\b/i.test(message) &&
    [500, 1500, 100, 1000].includes(extractedQty)
  ) {
    const alt = extractedQty === 500 ? "1500" : extractedQty === 1500 ? "500" : String(extractedQty * 10);
    return {
      field: "quantity",
      candidateValue: String(extractedQty),
      reason: "confirm_spoken_quantity",
      options: [String(extractedQty), alt],
    };
  }

  // Flag near-10-digit phone transcriptions in voice (e.g., 9 or 11 digits)
  const looseDigits = message.replace(/\D/g, "");
  if (
    !currentDraft.phone &&
    looseDigits.length >= 8 &&
    looseDigits.length <= 12 &&
    looseDigits.length !== 10 &&
    !(looseDigits.startsWith("91") && looseDigits.length === 12)
  ) {
    return {
      field: "phone",
      candidateValue: looseDigits,
      reason: "uncertain_phone_digits",
      options: [],
    };
  }

  return undefined;
}

const CATEGORY_STOP_WORDS = new Set([
  "i",
  "want",
  "to",
  "buy",
  "need",
  "order",
  "get",
  "quote",
  "for",
  "some",
  "the",
  "a",
  "an",
  "with",
  "in",
  "on",
  "by",
  "my",
  "our",
  "of",
  "and",
  "or",
  "pcs",
  "pieces",
  "units",
  "black",
  "white",
  "blue",
  "red",
  "green",
  "grey",
  "gray",
  "navy",
  "custom",
  "plain",
  "cotton",
  "running",
  "polo",
]);

const GENERIC_CATEGORY_MODIFIERS = new Set([
  "set",
  "holder",
  "box",
  "stand",
  "wear",
  "care",
  "oil",
  "water",
  "school",
  "college",
  "corporate",
  "industrial",
  "hotel",
  "hospitality",
  "security",
  "housekeeping",
  "healthcare",
  "women",
  "men",
  "kid",
  "traditional",
  "non",
  "stick",
  "microfiber",
  "plastic",
  "terracotta",
  "handheld",
  "garment",
  "mobile",
  "wall",
  "table",
  "pedestal",
  "ceiling",
  "food",
  "kitchen",
  "garbage",
  "waste",
  "disposal",
  "drying",
  "cleaning",
  "bag",
  "pan",
  "liner",
  "accessory",
]);

function normalizeToken(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (w.length <= 3 || w.endsWith("ss") || w === "shorts" || w === "pants" || w === "jeans") {
    return w;
  }
  if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith("s")) return w.slice(0, -1);
  return w;
}

function matchCategoryFromCatalogue(lower: string): {
  category?: string;
  ambiguousBagRequest: boolean;
} {
  const normalizedLower = lower.replace(/[-_]+/g, " ");
  const sortedCats = [...FACTORI_CATEGORIES].sort((a, b) => b.length - a.length);

  // 1. Direct exact phrase match against FACTORI_CATEGORIES (longest first)
  const directCat = sortedCats.find((cat) => {
    const normCat = cat.toLowerCase().replace(/[-_]+/g, " ");
    const escaped = normCat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(normalizedLower);
  });
  if (directCat) {
    return { category: directCat, ambiguousBagRequest: false };
  }

  // 2. Standard B2B abbreviations & shorthand
  if (/\bt[\s-]?shirts?\b|\btees?\b|\bpolo\b/i.test(lower)) {
    return { category: "T Shirts", ambiguousBagRequest: false };
  }
  if (/\bbackpack/i.test(lower)) {
    return { category: "Laptop Bags", ambiguousBagRequest: false };
  }
  if (/\buniform/i.test(lower)) {
    return { category: "Corporate & Industrial Uniforms", ambiguousBagRequest: false };
  }
  if (/\bnotebook/i.test(lower)) {
    return { category: "Diary", ambiguousBagRequest: false };
  }
  if (/\bgift|\bonboarding\s*kit/i.test(lower)) {
    return { category: "Corporate Gifting", ambiguousBagRequest: false };
  }

  // 3. Generic token-overlap matching against FACTORI_CATEGORIES (excluding bare "bag"/"bags")
  const msgTokens = normalizedLower
    .split(/[^a-z0-9]+/)
    .map(normalizeToken)
    .filter((t) => t.length >= 3 && !CATEGORY_STOP_WORDS.has(t));

  if (msgTokens.length > 0) {
    const msgSet = new Set(msgTokens);
    // Keep bare "I need some bags" ambiguous so the assistant clarifies bag type
    const hasSpecificNonBagToken = msgTokens.some((t) => t !== "bag");
    if (msgSet.has("bag") && !hasSpecificNonBagToken) {
      return { ambiguousBagRequest: true };
    }

    let bestCat: string | undefined;
    let bestScore = 0;
    for (const cat of sortedCats) {
      const catTokens = cat
        .toLowerCase()
        .replace(/'s\b/g, "")
        .split(/[^a-z0-9]+/)
        .map(normalizeToken)
        .filter((t) => t.length >= 3 && t !== "and");
      if (catTokens.length === 0) continue;

      const matchedCatTokens = catTokens.filter((ct) => msgSet.has(ct));
      if (matchedCatTokens.length === 0) continue;

      const allTokensMatched = matchedCatTokens.length === catTokens.length;
      const hasSpecificProductNoun = matchedCatTokens.some(
        (ct) => !GENERIC_CATEGORY_MODIFIERS.has(ct),
      );

      if (!allTokensMatched && !hasSpecificProductNoun) continue;

      // Full category token matches score highest (2.0+), followed by specific-noun partial matches (1.0+)
      const score =
        (allTokensMatched ? 2 : 1) +
        matchedCatTokens.length / catTokens.length +
        matchedCatTokens.length * 0.1;

      if (score > bestScore) {
        bestScore = score;
        bestCat = cat;
      }
    }
    if (bestCat) {
      return { category: bestCat, ambiguousBagRequest: false };
    }
  }

  if (/\bbags?\b/i.test(lower)) {
    return { ambiguousBagRequest: true };
  }
  return { ambiguousBagRequest: false };
}

function extractProductPhrase(message: string, fallbackCategory?: string): string | undefined {
  const cleaned = message
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, " ")
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, " ")
    .replace(/https?:\/\/[^\s]+/g, " ")
    .replace(
      /\b(?:i\s+would\s+like\s+to|i\s+want\s+to|i\s+need|we\s+need|looking\s+for|want\s+to|need\s+to|please\s+quote|quote\s+for|buy|order|get|source|manufacture)\b/gi,
      " ",
    )
    .replace(/\b\d{1,6}\s*(?:pcs|pieces|units|nos|qty|quantity)?\b/gi, " ")
    .replace(/\b(?:for|to|in|by|before|until|within)\s+.+$/i, " ")
    .replace(/^[\s,.;:\-]+|[\s,.;:\-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length >= 3 && cleaned.split(/\s+/).length <= 7) {
    return cleaned;
  }
  return fallbackCategory;
}

const EXPLICIT_NAME_REGEX =
  /(?:my\s+name\s+is|name\s*[:\-]|i\s*am|i'm|this\s+is|call\s+me)\s+([A-Za-z][A-Za-z.\s]{1,35}?)(?=[,\n;|0-9]|$)/i;

const NON_NAME_STOPWORDS = new Set([
  "name", "email", "mail", "phone", "mobile", "mob", "ph", "contact", "number", "no",
  "is", "my", "hi", "hello", "hey", "please", "thanks", "thank", "you", "change", "update",
  "to", "from", "for", "of", "the", "and", "or", "with", "by", "on", "in", "at", "an", "a",
  "delivery", "deliver", "delivered", "shipping", "ship", "location", "address", "place", "city", "state",
  "language", "switch", "custom", "quote", "quotation", "estimate", "order", "need", "want", "looking", "some",
  "interested", "sourcing", "source", "ordering", "buying", "buy", "getting", "get", "asking", "calling",
  "reaching", "writing", "working", "trying", "planning", "hoping", "needing", "wanting", "seeking",
  "checking", "inquiring", "enquiring", "requiring", "searching", "purchasing", "procuring", "representing",
  "urgent", "asap", "soon", "today", "tomorrow", "day", "days", "week", "weeks", "month", "months",
  "pcs", "pieces", "unit", "units", "qty", "quantity", "min", "minimum",
  "product", "products", "item", "items", "apparel", "merchandise", "stationery", "packaging", "garment", "garments",
  "tshirt", "tshirts", "shirt", "shirts", "hoodie", "hoodies", "sweatshirt", "sweatshirts", "jacket", "jackets",
  "uniform", "uniforms", "bag", "bags", "tote", "totes", "backpack", "backpacks", "laptop", "school", "college",
  "travel", "luggage", "gloves", "shorts", "shoes", "cap", "caps", "pen", "pens", "mug", "mugs",
  "towel", "towels", "bottle", "bottles", "diary", "diaries", "notebook", "notebooks", "gift", "gifts",
  "cotton", "leather", "canvas", "nylon", "polyester", "plastic", "metal", "microfiber",
  "corporate", "event", "wholesale", "retail", "offline", "online", "personal", "government", "education", "ngo",
  "hindi", "tamil", "english", "india", "indian",
  "jan", "january", "feb", "february", "mar", "march", "apr", "april", "may", "jun", "june",
  "jul", "july", "aug", "august", "sep", "september", "oct", "october", "nov", "november", "dec", "december",
]);

function collectClaimedNonNameTokens(draft: Partial<QuoteDraft>): Set<string> {
  const claimed = new Set<string>();
  const fields: Array<keyof QuoteDraft> = [
    "state",
    "city",
    "category",
    "product",
    "purposeOfProcurement",
    "deliveryTimeline",
    "customizationType",
  ];
  for (const field of fields) {
    const val = draft[field];
    if (typeof val !== "string") continue;
    for (const tok of val.toLowerCase().split(/[^a-z]+/)) {
      if (tok.length >= 2) claimed.add(tok);
    }
    if (field === "city" && val.toLowerCase() === "bengaluru") {
      claimed.add("bangalore");
    }
  }
  return claimed;
}

function sanitizeCandidateName(
  candidate: string | undefined,
  draftWithOtherSlots: Partial<QuoteDraft>,
): string | undefined {
  if (!candidate) return undefined;
  const cleaned = candidate.replace(/^[\s:\-]+|[\s:\-]+$/g, "").replace(/\s+/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (
    cleaned.length < 2 ||
    cleaned.length > 40 ||
    words.length < 1 ||
    words.length > 4 ||
    !/^[A-Za-z][A-Za-z.\s]*$/.test(cleaned)
  ) {
    return undefined;
  }

  const claimedTokens = collectClaimedNonNameTokens(draftWithOtherSlots);
  for (const word of words) {
    const norm = word.toLowerCase().replace(/\./g, "");
    if (!norm) continue;
    if (NON_NAME_STOPWORDS.has(norm) || claimedTokens.has(norm)) {
      return undefined;
    }
  }
  return cleaned;
}

export function extractFieldsHeuristically(
  message: string,
  currentDraft: QuoteDraft,
  draftPatch?: Partial<QuoteDraft>,
  options?: { allowUnlabelledName?: boolean; forceEditMode?: boolean },
): {
  patch: Partial<QuoteDraft>;
  isCorrection: boolean;
  explicitLanguage?: SupportedLanguage;
  ambiguousBagRequest: boolean;
  invalidQuantity?: number;
} {
  const patch: Partial<QuoteDraft> = {};
  let invalidQuantity: number | undefined;
  const lower = message.toLowerCase();
  const isCorrection =
    Boolean(options?.forceEditMode) ||
    /\b(change|update|correct|actually|instead|make\s+it|replace|switch|not\s+\d+)\b/i.test(lower);

  // Language detection (explicit switch command or script)
  const explicitLanguage = detectLanguageSwitchRequest(message);
  if (explicitLanguage) {
    patch.preferredLanguage = explicitLanguage;
  } else if (/[\u0B80-\u0BFF]/.test(message)) {
    patch.preferredLanguage = "Tamil";
  } else if (/[\u0900-\u097F]/.test(message)) {
    patch.preferredLanguage = "Hindi";
  }

  // Email (allow update if corrected)
  const emailMatch = message.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (emailMatch) patch.email = emailMatch[0];

  // Phone (Indian 10-digit or +91 format)
  const phoneMatch =
    message.match(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/) ||
    message.match(/\b(\d{10})\b/);
  if (phoneMatch) patch.phone = phoneMatch[1];

  // URL
  const urlMatch = message.match(/https?:\/\/[^\s]+/);
  if (urlMatch) patch.referenceUrl = urlMatch[0];

  // Timeline: supports BOTH "30 Days" AND natural dates like "by January 15" / "Jan 15"
  const dayMatch = lower.match(/\b(5|10|20|30|45|60|90)\s*days?\b/);
  const dateMatch = message.match(
    /\b(?:by|before|on|until)?\s*((?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:\s*,?\s*\d{4})?)\b/i,
  );
  if ((!currentDraft.deliveryTimeline || isCorrection) && !draftPatch?.deliveryTimeline) {
    if (dateMatch) {
      patch.deliveryTimeline = dateMatch[0].trim();
    } else if (dayMatch) {
      patch.deliveryTimeline = `${dayMatch[1]} Days`;
    } else if (/\burgent|asap|next\s+week\b/i.test(lower)) {
      patch.deliveryTimeline = "10 Days";
    } else if (/\bnext\s+month\b/i.test(lower)) {
      patch.deliveryTimeline = "30 Days";
    }
  }

  // Quantity — strip email, phone, and timeline/date numbers first
  if ((!currentDraft.quantity || isCorrection) && draftPatch?.quantity === undefined && !draftPatch?.deliveryTimeline) {
    let qtySource = message;
    if (emailMatch) qtySource = qtySource.replace(emailMatch[0], " ");
    if (phoneMatch) qtySource = qtySource.replace(phoneMatch[0], " ");
    if (dateMatch) qtySource = qtySource.replace(dateMatch[0], " ");
    qtySource = qtySource.replace(
      /\b\d+(?:\.\d+)?\s*(?:days?|weeks?|months?|gsm|ml|kg|gb|mb|oz|inch|inches|cm|mm|ltr|liters|litres|%)\b/gi,
      " ",
    );

    const qtyMatch = qtySource.match(
      /\b(\d{1,6})\s*(?:pcs|pieces|units|nos|qty|products?|items?|t-?shirts?|cotton|hoodies|bags|bottles|kits|sets|diaries|pens|uniforms|caps|mugs|towels|diyas|mats)?\b/i,
    );
    if (qtyMatch) {
      const n = Number(qtyMatch[1]);
      if (n >= MIN_ORDER_QUANTITY && n <= 500000) {
        patch.quantity = n;
      } else if (n < MIN_ORDER_QUANTITY) {
        invalidQuantity = n;
      }
    }
  }

  // Category matching first (disjoint from product & name)
  let ambiguousBagRequest = false;
  if (!currentDraft.category || isCorrection) {
    const matched = matchCategoryFromCatalogue(lower);
    ambiguousBagRequest = matched.ambiguousBagRequest;
    if (matched.category) {
      patch.category = matched.category;
    }
  }

  // Purpose of procurement
  if ((!currentDraft.purposeOfProcurement || isCorrection) && !draftPatch?.purposeOfProcurement) {
    const directPurpose = PROCUREMENT_PURPOSES.find((p) => lower.includes(p.toLowerCase()));
    if (directPurpose) {
      patch.purposeOfProcurement = directPurpose;
    } else if (/\bcorporate|office|company|employee|staff|onboarding|uniform/i.test(lower)) {
      patch.purposeOfProcurement = "Corporate";
    } else if (/\bevent|conference|fest|marathon/i.test(lower)) {
      patch.purposeOfProcurement = "Event";
    } else if (/\bwholesale|distributor|bulk\s*resale/i.test(lower)) {
      patch.purposeOfProcurement = "Wholesale Distribution";
    } else if (/\bschool|college|university/i.test(lower)) {
      patch.purposeOfProcurement = "Education Institution";
    } else if (/\bretail|store|ecommerce|amazon|flipkart|d2c/i.test(lower)) {
      patch.purposeOfProcurement = "Online Retailing";
    } else if (/\bpersonal\b/i.test(lower)) {
      patch.purposeOfProcurement = "Personal";
    }
  }

  // State & City
  for (const state of INDIAN_STATES) {
    if (lower.includes(state.toLowerCase())) {
      patch.state = state;
    }
    const cities = INDIAN_STATES_AND_CITIES[state] ?? [];
    for (const city of cities) {
      if (lower.includes(city.toLowerCase()) || (city === "Bengaluru" && lower.includes("bangalore"))) {
        patch.city = city;
        patch.state = state;
      }
    }
  }

  // Step 1 of Name extraction: explicit introduction (e.g. "My name is Vikram, I need 150 hoodies")
  // Claimed name spans are removed from productSource so name and item stay strictly disjoint.
  let productSource = message;
  const nonProductSnapshot: Partial<QuoteDraft> = {
    ...currentDraft,
    ...patch,
    ...draftPatch,
  };
  if ((!currentDraft.name || isCorrection) && !draftPatch?.name && !explicitLanguage && !ambiguousBagRequest) {
    const explicitName = message.match(EXPLICIT_NAME_REGEX);
    if (explicitName?.[1]) {
      const validExplicit = sanitizeCandidateName(explicitName[1], nonProductSnapshot);
      if (validExplicit) {
        patch.name = validExplicit;
        productSource = productSource.replace(explicitName[0], " ");
      }
    }
  }

  // Specific Product extraction (distinct from Category & Name; skip for pure UI clicks or language switches)
  // In post-quote edit mode, never overwrite currentDraft.product with generic quantity/location filler (e.g. "i want 1000 products").
  const isSimpleUiOrLangTurn = Boolean(
    explicitLanguage ||
      draftPatch?.deliveryTimeline ||
      draftPatch?.purposeOfProcurement ||
      (draftPatch?.state && draftPatch?.city) ||
      draftPatch?.name ||
      draftPatch?.email ||
      draftPatch?.phone,
  );
  const genericQtyOnlyPhrase = /\b\d+\s*(?:products?|items?|units?|pcs|pieces|nos|qty)\b/i.test(lower);
  const explicitProductCue = Boolean(
    patch.category ||
      draftPatch?.product ||
      (/\b(?:product|material|color|colour|size|gsm)\b/i.test(lower) && !genericQtyOnlyPhrase),
  );
  if (
    (!currentDraft.product || (isCorrection && (!options?.forceEditMode || explicitProductCue))) &&
    !ambiguousBagRequest &&
    !isSimpleUiOrLangTurn
  ) {
    const resolvedCat = patch.category || draftPatch?.category || currentDraft.category;
    if (resolvedCat) {
      const candidateProduct = extractProductPhrase(productSource, resolvedCat);
      if (
        candidateProduct &&
        !/^(?:products?|items?|units?|pcs|pieces|order|quote)$/i.test(candidateProduct.trim())
      ) {
        patch.product = candidateProduct;
      }
    }
  }

  // Step 2 of Name extraction: unlabelled text allowed ONLY at final contact step or alongside email/phone,
  // and never reusing any span already claimed by place, item, purpose, or timeline.
  const canExtractUnlabelledName = Boolean(
    options?.allowUnlabelledName || emailMatch || phoneMatch,
  );
  const slotSnapshot: Partial<QuoteDraft> = {
    ...currentDraft,
    ...patch,
    ...draftPatch,
  };
  if (
    !patch.name &&
    (!currentDraft.name || isCorrection) &&
    !draftPatch?.name &&
    !explicitLanguage &&
    !ambiguousBagRequest &&
    !isSimpleUiOrLangTurn &&
    canExtractUnlabelledName
  ) {
    {
      let stripped = message;
      if (emailMatch) stripped = stripped.replace(emailMatch[0], " ");
      if (phoneMatch) stripped = stripped.replace(phoneMatch[0], " ");
      if (urlMatch) stripped = stripped.replace(urlMatch[0], " ");
      if (dateMatch) stripped = stripped.replace(dateMatch[0], " ");
      for (const claimedVal of [
        patch.state,
        patch.city,
        patch.category,
        patch.product,
        patch.purposeOfProcurement,
        patch.deliveryTimeline,
        currentDraft.state,
        currentDraft.city,
        currentDraft.category,
        currentDraft.product,
        currentDraft.purposeOfProcurement,
        currentDraft.deliveryTimeline,
      ]) {
        if (claimedVal) {
          const escaped = claimedVal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          stripped = stripped.replace(new RegExp(`\\b${escaped}\\b`, "gi"), " ");
        }
      }
      stripped = stripped.replace(/\+91/g, " ");

      const segments = stripped
        .split(/[,;|\n]+/)
        .map((s) => s.replace(/^[\s:\-]+|[\s:\-]+$/g, "").trim())
        .filter(Boolean);

      for (const seg of segments) {
        const candidate = sanitizeCandidateName(seg, slotSnapshot);
        if (candidate) {
          patch.name = candidate;
          break;
        }
      }
    }
  }

  // Customization detection
  if (/\bembroid/i.test(lower)) patch.customizationType = "Embroidery";
  else if (/\bscreen\s*print/i.test(lower)) patch.customizationType = "Screen Print";
  else if (/\bdtf/i.test(lower)) patch.customizationType = "DTF Print";
  else if (/\blaser|engrav/i.test(lower)) patch.customizationType = "Laser Engraving";
  else if (/\bprivate\s*label/i.test(lower)) patch.customizationType = "Private Label";

  // Capture requirement details if substantive
  const isPureQuickClick = Boolean(
    draftPatch?.deliveryTimeline ||
      draftPatch?.purposeOfProcurement ||
      (draftPatch?.state && draftPatch?.city) ||
      draftPatch?.name ||
      draftPatch?.email ||
      draftPatch?.phone ||
      explicitLanguage,
  );
  if (!isPureQuickClick && !ambiguousBagRequest && message.trim().length > 6 && !emailMatch && !phoneMatch) {
    patch.requirementDetails = currentDraft.requirementDetails && !isCorrection
      ? `${currentDraft.requirementDetails}; ${message.trim()}`
      : message.trim();
  }

  return { patch, isCorrection, explicitLanguage, ambiguousBagRequest, invalidQuantity };
}

function pickNextFocusStep(missing: string[], hasAmbiguity: boolean): FocusStep | null {
  if (hasAmbiguity) return "ambiguity";
  if (missing.includes("category")) return "category";
  if (missing.includes("product")) return "product";
  if (missing.includes("quantity")) return "quantity";
  if (missing.includes("purposeOfProcurement")) return "purposeOfProcurement";
  if (missing.includes("deliveryTimeline")) return "deliveryTimeline";
  if (missing.includes("state") || missing.includes("city")) return "location";
  if (missing.includes("name") || missing.includes("email") || missing.includes("phone")) {
    return "contact";
  }
  return null;
}

function buildQuickControlForFocus(
  focus: FocusStep | null,
  language: SupportedLanguage,
  ambiguity?: PendingAmbiguity | null,
  validationError?: "askInvalidEmail" | "askInvalidPhone" | "askInvalidQuantity",
): QuickControl | undefined {
  const t = TRANSLATIONS[language];
  if (!focus) return undefined;

  if (focus === "ambiguity" && ambiguity) {
    return {
      type: ambiguity.field === "category" ? "chips" : "ambiguity_confirm",
      field: ambiguity.field,
      label: t.quickLabels.confirmChoice,
      options: ambiguity.options,
    };
  }
  if (focus === "category") {
    return {
      type: "category_select",
      field: "category",
      label: t.quickLabels.selectCategory,
      options: [...FACTORI_CATEGORIES],
    };
  }
  if (focus === "quantity" || (focus === "validation" && validationError === "askInvalidQuantity")) {
    return {
      type: "quantity_chips",
      field: "quantity",
      label: t.quickLabels.orderQuantity,
      options: ["100", "250", "500", "1000", "2500"],
    };
  }
  if (focus === "purposeOfProcurement") {
    return {
      type: "chips",
      field: "purposeOfProcurement",
      label: t.quickLabels.purpose,
      options: [...PROCUREMENT_PURPOSES],
    };
  }
  if (focus === "deliveryTimeline") {
    return {
      type: "chips",
      field: "deliveryTimeline",
      label: t.quickLabels.timeline,
      options: [...DELIVERY_TIMELINES],
    };
  }
  if (focus === "location") {
    return {
      type: "state_city_select",
      field: "state",
      label: t.quickLabels.selectStateCity,
      options: INDIAN_STATES,
    };
  }
  if (focus === "contact") {
    return {
      type: "contact_form",
      field: "contact",
      label: t.quickLabels.contactDetails,
    };
  }
  return undefined;
}

function buildLocalizedFollowUp(
  focus: FocusStep | null,
  missing: string[],
  lang: SupportedLanguage,
  ambiguity?: PendingAmbiguity | null,
  validationError?: "askInvalidEmail" | "askInvalidPhone" | "askInvalidQuantity",
): {
  text: string;
  localizationKey: string;
  localizationParams?: Record<string, string | number>;
} {
  const t = TRANSLATIONS[lang];

  if (validationError) {
    return {
      text: t.prompts[validationError],
      localizationKey: validationError,
    };
  }

  if (focus === "ambiguity" && ambiguity) {
    if (ambiguity.reason === "ambiguous_bags") {
      return {
        text: t.prompts.askBagType,
        localizationKey: "askBagType",
      };
    }
    const opts = ambiguity.options.join(" / ");
    return {
      text: `${t.prompts.confirmAmbiguityPrefix} **${ambiguity.candidateValue}**${opts ? ` (${opts})` : ""}?`,
      localizationKey: "confirmAmbiguityPrefix",
      localizationParams: { value: ambiguity.candidateValue },
    };
  }

  switch (focus) {
    case "category":
      return { text: t.prompts.askCategory, localizationKey: "askCategory" };
    case "product":
      return { text: t.prompts.askProduct, localizationKey: "askProduct" };
    case "quantity":
      return { text: t.prompts.askQuantity, localizationKey: "askQuantity" };
    case "purposeOfProcurement":
      return { text: t.prompts.askPurpose, localizationKey: "askPurpose" };
    case "deliveryTimeline":
      return { text: t.prompts.askTimeline, localizationKey: "askTimeline" };
    case "location":
      return { text: t.prompts.askLocation, localizationKey: "askLocation" };
    case "contact": {
      const missingKeys = (["name", "email", "phone"] as const).filter((k) =>
        missing.includes(k),
      );
      const missingLabels = missingKeys.map((k) => t.fields[k]);
      return {
        text: `${t.prompts.askContactPrefix} **${missingLabels.join(", ")}**.`,
        localizationKey: "askContactPrefix",
        localizationParams: { fieldKeys: missingKeys.join(",") },
      };
    }
    default:
      return { text: t.prompts.askProduct, localizationKey: "askProduct" };
  }
}

export async function runGatheringTurn(params: {
  message: string;
  currentDraft: QuoteDraft;
  history: ChatMessage[];
  modality?: InputModality;
  draftPatch?: Partial<QuoteDraft>;
}): Promise<GatheringResult> {
  const modality: InputModality = params.modality ?? "chat";

  // Check if user is resolving a pending ambiguity from previous turn
  let clearedAmbiguity: PendingAmbiguity | null | undefined = params.currentDraft.pendingAmbiguity;
  const ambiguityResolvedPatch: Partial<QuoteDraft> = {};
  if (clearedAmbiguity) {
    if (clearedAmbiguity.field === "quantity") {
      const numMatch = params.message.match(/\b(\d{1,6})\b/);
      if (numMatch) {
        const qtyVal = Number(numMatch[1]);
        if (qtyVal >= MIN_ORDER_QUANTITY) {
          ambiguityResolvedPatch.quantity = qtyVal;
        }
        clearedAmbiguity = null;
      }
    } else if (clearedAmbiguity.field === "phone") {
      const digits = params.message.replace(/\D/g, "");
      const norm = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
      if (norm.length === 10) {
        ambiguityResolvedPatch.phone = norm;
        clearedAmbiguity = null;
      }
    } else if (clearedAmbiguity.field === "category") {
      const bagMatch = ["Laptop Bags", "School & College Bags", "Tote Bags", "Travel Bags & Luggage"].find(
        (c) => params.message.toLowerCase().includes(c.toLowerCase().split(" ")[0]),
      );
      if (bagMatch || params.draftPatch?.category) {
        const chosen = params.draftPatch?.category || bagMatch;
        if (chosen) {
          ambiguityResolvedPatch.category = chosen;
          ambiguityResolvedPatch.product = chosen;
          clearedAmbiguity = null;
        }
      }
    }
  }

  const nonContactMissing = computeMissingFields(params.currentDraft).filter(
    (f) => f !== "name" && f !== "email" && f !== "phone" && f !== "preferredLanguage",
  );
  const lastAssistantMsg = [...params.history].reverse().find((m) => m.role === "assistant");
  const isAwaitingContact = Boolean(
    lastAssistantMsg?.localizationKey === "askContactPrefix" || nonContactMissing.length === 0,
  );
  const hasExplicitNameIntro = EXPLICIT_NAME_REGEX.test(params.message);

  const validation = validateContactAndQuantity(params.message);
  const { patch: heuristicPatch, isCorrection, explicitLanguage, ambiguousBagRequest, invalidQuantity } =
    extractFieldsHeuristically(params.message, params.currentDraft, params.draftPatch, {
      allowUnlabelledName: isAwaitingContact,
    });
  let effectiveValidationError = validation.validationError;
  if (!effectiveValidationError && invalidQuantity !== undefined && !params.draftPatch?.quantity) {
    effectiveValidationError = "askInvalidQuantity";
  }

  const voiceAmbiguity = detectVoiceAmbiguity(
    params.message,
    modality,
    params.currentDraft,
    heuristicPatch.quantity,
  );

  // Do not lock ambiguous voice quantity until user confirms
  if (voiceAmbiguity?.field === "quantity") {
    delete heuristicPatch.quantity;
  }

  const bagAmbiguity: PendingAmbiguity | undefined = ambiguousBagRequest
    ? {
        field: "category",
        candidateValue: "Bags",
        reason: "ambiguous_bags",
        options: ["Laptop Bags", "School & College Bags", "Tote Bags", "Travel Bags & Luggage"],
      }
    : undefined;

  const nextAmbiguity = voiceAmbiguity ?? bagAmbiguity ?? clearedAmbiguity ?? null;

  const mergedPre: QuoteDraft = {
    ...params.currentDraft,
    ...heuristicPatch,
    ...ambiguityResolvedPatch,
    ...params.draftPatch,
    pendingAmbiguity: nextAmbiguity,
  };

  const lang: SupportedLanguage = mergedPre.preferredLanguage || "English";

  // Skip LLM call if this is purely a language switch or simple quick-picker click
  const isQuickPickerTurn = Boolean(
    (params.draftPatch?.state && params.draftPatch?.city) ||
      params.draftPatch?.purposeOfProcurement ||
      params.draftPatch?.deliveryTimeline ||
      params.draftPatch?.category ||
      (params.draftPatch?.name && params.draftPatch?.email && params.draftPatch?.phone),
  );
  const skipLlm = Boolean(
    (explicitLanguage && params.message.trim().split(/\s+/).length <= 8) ||
      (isQuickPickerTurn && params.message.trim().split(/\s+/).length <= 8),
  );

  interface LlmExtraction {
    extracted: Partial<QuoteDraft>;
    isCorrection?: boolean;
  }

  let llmExtracted: Partial<QuoteDraft> = {};
  if (!skipLlm && !effectiveValidationError && !nextAmbiguity) {
    const recentHistory = params.history
      .slice(-4)
      .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
      .join("\n");

    const { data, usedAi } = await generateStructuredJson<LlmExtraction>({
      systemInstruction: buildSlotExtractorSystemPrompt(lang),
      userPrompt: `Current Draft JSON:
${JSON.stringify(mergedPre, null, 2)}

Recent Chat:
${recentHistory}

Latest Customer Message (${modality} mode):
${params.message}`,
      fallback: () => ({ extracted: {}, isCorrection: false }),
    });

    if (usedAi && data?.extracted) {
      for (const [k, v] of Object.entries(data.extracted)) {
        if (v !== null && v !== undefined && v !== "") {
          if (k === "quantity" && /^\s*\d+\s*days?\s*$/i.test(params.message)) continue;
          // Only overwrite an existing field if this turn is a correction or field wasn't set yet
          const currentVal = (mergedPre as Record<string, unknown>)[k];
          if (currentVal === undefined || currentVal === "" || data.isCorrection || isCorrection) {
            if (k === "quantity" && typeof v === "number" && v < MIN_ORDER_QUANTITY) {
              effectiveValidationError = effectiveValidationError ?? "askInvalidQuantity";
              continue;
            }
            if (k === "name") {
              const hasContactEvidence = Boolean(
                isAwaitingContact ||
                  hasExplicitNameIntro ||
                  heuristicPatch.email ||
                  heuristicPatch.phone ||
                  llmExtracted.email ||
                  llmExtracted.phone ||
                  params.draftPatch?.name,
              );
              if (!hasContactEvidence) continue;
              const combinedForCheck: Partial<QuoteDraft> = {
                ...mergedPre,
                ...Object.fromEntries(
                  Object.entries(data.extracted).filter(([ek]) => ek !== "name"),
                ),
                ...params.draftPatch,
              };
              const validName = sanitizeCandidateName(String(v), combinedForCheck);
              if (!validName) continue;
              (llmExtracted as Record<string, unknown>).name = validName;
              continue;
            }
            (llmExtracted as Record<string, unknown>)[k] = v;
          }
        }
      }
    }
  }

  const updatedDraft: QuoteDraft = {
    ...mergedPre,
    ...llmExtracted,
    ...params.draftPatch,
    pendingAmbiguity: nextAmbiguity,
  };

  const finalLang: SupportedLanguage = updatedDraft.preferredLanguage || "English";
  const missingFields = computeMissingFields(updatedDraft);
  const readyToGenerate =
    missingFields.length === 0 && !updatedDraft.pendingAmbiguity && !effectiveValidationError;

  if (readyToGenerate) {
    const readyText =
      renderLocalizedPrompt(finalLang, "readyGenerating") ||
      TRANSLATIONS[finalLang].prompts.readyGenerating;
    return {
      updatedDraft,
      missingFields: [],
      readyToGenerate: true,
      assistantReply: readyText,
      localizationKey: "readyGenerating",
      languageChangedTo: explicitLanguage,
    };
  }

  const focusStep = effectiveValidationError
    ? "validation"
    : pickNextFocusStep(missingFields, Boolean(updatedDraft.pendingAmbiguity));

  const followUp = buildLocalizedFollowUp(
    focusStep,
    missingFields,
    finalLang,
    updatedDraft.pendingAmbiguity,
    effectiveValidationError,
  );

  const prefixNotice = explicitLanguage
    ? `${TRANSLATIONS[finalLang].prompts.languageSwitched}\n\n`
    : "";

  return {
    updatedDraft,
    missingFields,
    readyToGenerate: false,
    assistantReply: `${prefixNotice}${followUp.text}`,
    localizationKey: followUp.localizationKey,
    localizationParams: followUp.localizationParams,
    quickControl: buildQuickControlForFocus(
      focusStep,
      finalLang,
      updatedDraft.pendingAmbiguity,
      effectiveValidationError,
    ),
    languageChangedTo: explicitLanguage,
  };
}
