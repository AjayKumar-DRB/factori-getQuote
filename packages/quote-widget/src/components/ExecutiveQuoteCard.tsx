import * as React from "react";
import { TRANSLATIONS, type GeneratedQuote, type SupportedLanguage } from "@factori/shared";
import { EstimateSlip } from "./EstimateSlip";

interface ExecutiveQuoteCardProps {
  quote: GeneratedQuote;
  language: SupportedLanguage;
  converted: boolean;
  loading: boolean;
  onAction: (
    action: "request_sample" | "confirm_order" | "upgrade_tier" | "record_request",
    targetQuantity?: number,
  ) => void;
}

export function ExecutiveQuoteCard({
  quote,
  language,
  converted,
  loading,
  onAction,
}: ExecutiveQuoteCardProps) {
  return (
    <EstimateSlip
      quote={quote}
      draft={{
        preferredLanguage: language,
        phoneCountryCode: "+91",
        category: quote.category,
        product: quote.product,
        quantity: quote.quantity,
        agreedToTerms: true,
        subscribeUpdates: true,
      }}
      language={language}
      converted={converted}
      loading={loading}
      onAction={onAction}
    />
  );
}

export { TRANSLATIONS };
