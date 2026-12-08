import {
  TRANSLATIONS,
  renderLocalizedPrompt,
  type ChatMessage,
  type GeneratedQuote,
  type QuoteDraft,
  type SupportedLanguage,
} from "@factori/shared";
import { generateTextWithFallback } from "../lib/llm.js";
import { buildEstimateNarrationPrompt } from "./instructions.js";

export function buildDeterministicEstimateNarration(
  draft: QuoteDraft,
  quote: GeneratedQuote,
): { text: string; localizationKey: string; localizationParams: Record<string, string | number> } {
  const lang: SupportedLanguage = draft.preferredLanguage || "English";
  const name = draft.name || "Partner";
  const purpose = draft.purposeOfProcurement || "procurement";

  if (quote.pricingStatus === "catalogue_estimate") {
    const unitPrice = (quote.unitPriceInr ?? 0) + quote.customizationPerUnitInr;
    const subtotal = quote.subtotalInr ?? unitPrice * quote.quantity;
    const params = {
      name,
      purpose,
      quoteRef: quote.quoteRef,
      quantity: quote.quantity.toLocaleString("en-IN"),
      product: quote.skuMatched || quote.product,
      unitPrice: unitPrice.toLocaleString("en-IN"),
      subtotal: subtotal.toLocaleString("en-IN"),
    };
    return {
      text:
        renderLocalizedPrompt(lang, "quoteSummaryCatalogue", params) ||
        TRANSLATIONS.English.prompts.quoteSummaryCatalogue,
      localizationKey: "quoteSummaryCatalogue",
      localizationParams: params,
    };
  }

  if (quote.pricingStatus === "indicative_web_estimate") {
    const minUnit = quote.priceRangeInr?.min ?? quote.unitPriceInr ?? 0;
    const maxUnit = quote.priceRangeInr?.max ?? quote.unitPriceInr ?? 0;
    const minTotal = quote.totalRangeInr?.min ?? quote.subtotalInr ?? 0;
    const maxTotal = quote.totalRangeInr?.max ?? quote.subtotalInr ?? 0;
    const params = {
      name,
      purpose,
      quoteRef: quote.quoteRef,
      quantity: quote.quantity.toLocaleString("en-IN"),
      product: quote.product,
      minUnit: minUnit.toLocaleString("en-IN"),
      maxUnit: maxUnit.toLocaleString("en-IN"),
      minTotal: minTotal.toLocaleString("en-IN"),
      maxTotal: maxTotal.toLocaleString("en-IN"),
    };
    return {
      text:
        renderLocalizedPrompt(lang, "quoteSummaryWeb", params) ||
        TRANSLATIONS.English.prompts.quoteSummaryWeb,
      localizationKey: "quoteSummaryWeb",
      localizationParams: params,
    };
  }

  const params = {
    name,
    purpose,
    quoteRef: quote.quoteRef,
    quantity: quote.quantity.toLocaleString("en-IN"),
    product: quote.product,
  };
  return {
    text:
      renderLocalizedPrompt(lang, "quoteSummaryUnavailable", params) ||
      TRANSLATIONS.English.prompts.quoteSummaryUnavailable,
    localizationKey: "quoteSummaryUnavailable",
    localizationParams: params,
  };
}

export async function presentQuoteAsCmo(params: {
  draft: QuoteDraft;
  quote: GeneratedQuote;
  followUpMessage?: string;
  history?: ChatMessage[];
}): Promise<{
  text: string;
  localizationKey?: string;
  localizationParams?: Record<string, string | number>;
}> {
  const lang: SupportedLanguage = params.draft.preferredLanguage || "English";
  const deterministic = buildDeterministicEstimateNarration(params.draft, params.quote);

  const userPrompt = `Buyer Draft:
${JSON.stringify(params.draft, null, 2)}

Generated Quote:
${JSON.stringify(params.quote, null, 2)}

${params.followUpMessage ? `Customer's Latest Message: ${params.followUpMessage}` : "Present the initial CMO conversion pitch alongside the right-side Estimate Document."}`;

  const { text, usedAi } = await generateTextWithFallback({
    systemInstruction: buildEstimateNarrationPrompt(lang),
    userPrompt,
    fallback: () => deterministic.text,
  });

  // Keep localizationKey only when fallback was used so deterministic prompts translate cleanly without re-calling LLM
  if (!usedAi) {
    return deterministic;
  }

  return { text };
}
