import { z } from "zod";
import {
  FACTORI_CATEGORIES,
  INDIAN_STATES,
  PROCUREMENT_PURPOSES,
  SUPPORTED_LANGUAGES,
} from "./catalog.js";

export const MIN_ORDER_QUANTITY = 100;

export const SupportedLanguageSchema = z.enum(SUPPORTED_LANGUAGES);
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export const WorkflowStageSchema = z.enum([
  "gathering",
  "generating",
  "presenting",
  "converted",
]);
export type WorkflowStage = z.infer<typeof WorkflowStageSchema>;

export const InputModalitySchema = z.enum(["chat", "voice"]);
export type InputModality = z.infer<typeof InputModalitySchema>;

export const PendingAmbiguitySchema = z.object({
  field: z.string(),
  candidateValue: z.string(),
  reason: z.string(),
  options: z.array(z.string()).default([]),
});
export type PendingAmbiguity = z.infer<typeof PendingAmbiguitySchema>;

export const QuoteDraftSchema = z.object({
  // 11 core business fields
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  phoneCountryCode: z.string().default("+91"),
  phone: z.string().trim().min(10).max(15).optional(),
  category: z.enum(FACTORI_CATEGORIES).or(z.string().min(1)).optional(),
  product: z.string().trim().min(1).optional(),
  purposeOfProcurement: z.enum(PROCUREMENT_PURPOSES).or(z.string().min(1)).optional(),
  preferredLanguage: SupportedLanguageSchema.default("English"),
  quantity: z.number().int().min(MIN_ORDER_QUANTITY).optional(),
  deliveryTimeline: z.string().trim().min(1).optional(),
  state: z.enum(INDIAN_STATES as [string, ...string[]]).or(z.string().min(1)).optional(),
  city: z.string().trim().min(1).optional(),

  // Additional enrichment & state control
  requirementDetails: z.string().trim().optional(),
  referenceUrl: z.string().url().optional(),
  customizationType: z.string().trim().optional(),
  pendingAmbiguity: PendingAmbiguitySchema.nullable().optional(),
  agreedToTerms: z.boolean().default(true),
  subscribeUpdates: z.boolean().default(true),
});
export type QuoteDraft = z.infer<typeof QuoteDraftSchema>;

export const PricingStatusSchema = z.enum([
  "catalogue_estimate",
  "indicative_web_estimate",
  "price_unavailable",
]);
export type PricingStatus = z.infer<typeof PricingStatusSchema>;

export const ExternalReferenceSchema = z.object({
  title: z.string(),
  priceInr: z.number().nullable(),
  currency: z.string().default("INR"),
  sourceName: z.string(),
  url: z.string(),
  retrievedAt: z.string(),
});
export type ExternalReference = z.infer<typeof ExternalReferenceSchema>;

export const QuoteLineItemSchema = z.object({
  label: z.string(),
  quantity: z.number(),
  unitPriceInr: z.number().nullable(),
  totalInr: z.number().nullable(),
});

export const TierUpgradeSuggestionSchema = z.object({
  targetQuantity: z.number(),
  newUnitPriceInr: z.number(),
  savingsPercent: z.number(),
  totalSavingsInr: z.number(),
  message: z.string(),
});

export const PriceRangeSchema = z.object({
  min: z.number(),
  max: z.number(),
});

export const GeneratedQuoteSchema = z.object({
  quoteRef: z.string(),
  pricingStatus: PricingStatusSchema,
  source: z.enum(["internal_db", "external_web", "unavailable"]),
  currency: z.string().default("INR"),
  sourceUrl: z.string().optional(),
  sourceNotes: z.string(),
  skuMatched: z.string().nullable(),
  category: z.string(),
  product: z.string(),
  quantity: z.number(),
  manufacturingMode: z.enum(["ready_stock", "contract_manufacturing", "pending_review"]),
  unitPriceInr: z.number().nullable(),
  priceRangeInr: PriceRangeSchema.nullable().optional(),
  customizationPerUnitInr: z.number().default(0),
  subtotalInr: z.number().nullable(),
  totalRangeInr: PriceRangeSchema.nullable().optional(),
  gstPercent: z.number().nullable().optional(),
  gstAmountInr: z.number().nullable().optional(),
  freightEstimateInr: z.number().nullable().optional(),
  totalInvestmentInr: z.number().nullable(),
  estimatedDeliveryDays: z.number().nullable(),
  timelineFeasible: z.boolean().nullable(),
  timelineNote: z.string(),
  samplingAvailable: z.boolean(),
  samplingLeadDays: z.number(),
  lineItems: z.array(QuoteLineItemSchema),
  externalReferences: z.array(ExternalReferenceSchema).default([]),
  tierUpgrade: TierUpgradeSuggestionSchema.optional(),
  cmoHighlights: z.array(z.string()).default([]),
});
export type GeneratedQuote = z.infer<typeof GeneratedQuoteSchema>;

export const QuickControlSchema = z.object({
  type: z.enum([
    "chips",
    "category_select",
    "state_city_select",
    "quantity_chips",
    "contact_form",
    "ambiguity_confirm",
    "confirm_generate",
  ]),
  field: z.string(),
  label: z.string(),
  options: z.array(z.string()).optional(),
});
export type QuickControl = z.infer<typeof QuickControlSchema>;

export const ChatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant", "system"]),
  content: z.string(),
  createdAt: z.string(),
  modality: InputModalitySchema.default("chat"),
  stage: WorkflowStageSchema.optional(),
  localizationKey: z.string().optional(),
  localizationParams: z.record(z.union([z.string(), z.number()])).optional(),
  translatedContents: z.record(z.string()).optional(),
  quickControl: QuickControlSchema.optional(),
  quote: GeneratedQuoteSchema.optional(),
  statusEvents: z.array(z.string()).optional(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatRequestSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().trim().min(1),
  modality: InputModalitySchema.default("chat"),
  preferredLanguage: SupportedLanguageSchema.optional(),
  draftPatch: QuoteDraftSchema.partial().optional(),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const LanguageSwitchRequestSchema = z.object({
  sessionId: z.string().optional(),
  language: SupportedLanguageSchema,
});
export type LanguageSwitchRequest = z.infer<typeof LanguageSwitchRequestSchema>;

export const ChatResponseSchema = z.object({
  sessionId: z.string(),
  stage: WorkflowStageSchema,
  draft: QuoteDraftSchema,
  missingFields: z.array(z.string()),
  quote: GeneratedQuoteSchema.optional(),
  reply: ChatMessageSchema,
  messages: z.array(ChatMessageSchema).optional(),
  statusEvents: z.array(z.string()),
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;

export const ConversionActionSchema = z.object({
  action: z.enum([
    "request_sample",
    "confirm_order",
    "upgrade_tier",
    "record_request",
    "connect_representative",
  ]),
  targetQuantity: z.number().int().min(MIN_ORDER_QUANTITY).optional(),
});
export type ConversionAction = z.infer<typeof ConversionActionSchema>;
