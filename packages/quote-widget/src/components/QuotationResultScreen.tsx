import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Globe,
  Languages,
  Loader2,
  PhoneCall,
  RotateCcw,
} from "lucide-react";
import {
  TRANSLATIONS,
  renderTemplate,
  type GeneratedQuote,
  type QuoteDraft,
  type SupportedLanguage,
} from "@factori/shared";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { downloadPlainInvoicePdf } from "../lib/pdfInvoice";

export interface QuotationResultScreenProps {
  quote: GeneratedQuote;
  draft: QuoteDraft;
  language: SupportedLanguage;
  generatedAt: string;
  representativeRequested: boolean;
  representativeMessage?: string;
  actionLoading: boolean;
  onConnectRepresentative: () => void;
  onEditRequirements: () => void;
  onStartNewQuote: () => void;
}

export function QuotationResultScreen({
  quote,
  draft,
  language,
  generatedAt,
  representativeRequested,
  representativeMessage,
  actionLoading,
  onConnectRepresentative,
  onEditRequirements,
  onStartNewQuote,
}: QuotationResultScreenProps) {
  const [viewEnglish, setViewEnglish] = React.useState(false);
  const [downloadingPdf, setDownloadingPdf] = React.useState(false);

  React.useEffect(() => {
    if (language === "English") setViewEnglish(false);
  }, [language]);

  const effectiveLang: SupportedLanguage =
    viewEnglish && language !== "English" ? "English" : language;
  const t = TRANSLATIONS[effectiveLang].estimate;

  const isCatalogue = quote.pricingStatus === "catalogue_estimate";
  const isWeb = quote.pricingStatus === "indicative_web_estimate";
  const isUnavailable = quote.pricingStatus === "price_unavailable";

  const statusBadgeText = isCatalogue
    ? t.statusCatalogue
    : isWeb
      ? t.statusWebIndicative
      : t.statusUnavailable;

  const sourceLabel = isCatalogue
    ? t.sourceCatalogueDesc
    : isWeb
      ? t.sourceWebDesc
      : t.sourceUnavailableDesc;

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      await downloadPlainInvoicePdf({
        quote,
        draft,
        language: effectiveLang,
        generatedAt,
      });
    } catch (error) {
      console.error("Failed to generate estimate PDF", error);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="mt-3 w-full space-y-3">
      {/* Minimal Estimate Card */}
      <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white shadow-xs">
        {/* Compact Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B2E4F] px-4 py-3 text-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-display font-extrabold">
                factori<span className="text-[#FF5E14]">.com</span>
              </span>
              <span className="text-white/50">•</span>
              <span className="font-semibold text-[#E3C860]">{quote.quoteRef}</span>
              <span className="text-[11px] text-[#C6D5E3]">{generatedAt.slice(0, 10)}</span>
            </div>
            <div className="mt-0.5 truncate text-sm font-bold text-white">
              {quote.quantity.toLocaleString("en-IN")} × {quote.skuMatched || quote.product}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isCatalogue && (
              <Badge variant="success">
                <Database className="h-3 w-3" />
                {statusBadgeText}
              </Badge>
            )}
            {isWeb && (
              <Badge variant="gold">
                <Globe className="h-3 w-3" />
                {statusBadgeText}
              </Badge>
            )}
            {isUnavailable && (
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900">
                <AlertTriangle className="h-3 w-3" />
                {statusBadgeText}
              </Badge>
            )}
            {language !== "English" && (
              <button
                type="button"
                onClick={() => setViewEnglish((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/20 cursor-pointer"
              >
                <Languages className="h-3 w-3" />
                {viewEnglish ? t.viewInLocal : t.viewInEnglish}
              </button>
            )}
          </div>
        </div>

        {/* Minimal Necessary Details */}
        <div className="space-y-3 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[#5A6B7E]">
            <span>
              <strong className="text-[#12263A]">{draft.name || "—"}</strong>
              {draft.city ? ` • ${draft.city}${draft.state ? `, ${draft.state}` : ""}` : ""}
              {draft.deliveryTimeline ? ` • ${draft.deliveryTimeline}` : ""}
            </span>
            <span>{sourceLabel}</span>
          </div>

          {isUnavailable ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-900">
              {t.unavailableMessage}
            </div>
          ) : isWeb && quote.priceRangeInr && quote.totalRangeInr ? (
            <div className="rounded-lg border border-[#E3E8EF] bg-[#FAFBFC] p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#5A6B7E]">{t.unitPriceRangeLabel}</span>
                <span className="font-semibold text-[#12263A]">
                  ₹{quote.priceRangeInr.min.toLocaleString("en-IN")} – ₹
                  {quote.priceRangeInr.max.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#E3E8EF] pt-1.5 text-sm">
                <span className="font-bold text-[#0B2E4F]">{t.estimatedRangeTotalLabel}</span>
                <span className="font-extrabold text-[#FF5E14]">
                  ₹{quote.totalRangeInr.min.toLocaleString("en-IN")} – ₹
                  {quote.totalRangeInr.max.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-[#E3E8EF] bg-[#FAFBFC] p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#5A6B7E]">{t.unitPriceCol}</span>
                <span className="font-semibold text-[#12263A]">
                  ₹{(quote.unitPriceInr ?? 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5A6B7E]">{t.subtotalLabel}</span>
                <span className="font-semibold text-[#12263A]">
                  ₹{(quote.subtotalInr ?? 0).toLocaleString("en-IN")}
                </span>
              </div>
              {quote.gstAmountInr !== null && quote.gstAmountInr !== undefined && (
                <div className="flex items-center justify-between">
                  <span className="text-[#5A6B7E]">
                    {t.gstLabel} ({quote.gstPercent}%)
                  </span>
                  <span className="font-medium text-[#12263A]">
                    ₹{quote.gstAmountInr.toLocaleString("en-IN")}
                  </span>
                </div>
              )}
              {quote.freightEstimateInr !== null && quote.freightEstimateInr !== undefined && (
                <div className="flex items-center justify-between">
                  <span className="text-[#5A6B7E]">{t.freightLabel}</span>
                  <span className="font-medium text-[#12263A]">
                    ₹{quote.freightEstimateInr.toLocaleString("en-IN")}
                  </span>
                </div>
              )}
              {quote.totalInvestmentInr !== null && (
                <div className="flex items-center justify-between border-t border-[#E3E8EF] pt-1.5 text-sm">
                  <span className="font-bold text-[#0B2E4F]">{t.estimatedTotalLabel}</span>
                  <span className="font-extrabold text-[#FF5E14]">
                    ₹{quote.totalInvestmentInr.toLocaleString("en-IN")}
                  </span>
                </div>
              )}
            </div>
          )}

          {quote.externalReferences && quote.externalReferences.length > 0 && (
            <div className="space-y-1 text-[11px] text-[#5A6B7E]">
              <div className="font-semibold text-[#0B2E4F]">{t.externalRefsHeading}</div>
              {quote.externalReferences.slice(0, 3).map((ref, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0B2E4F] underline hover:text-[#FF5E14]"
                  >
                    <span className="truncate max-w-[260px]">{ref.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  <span>
                    {ref.retrievedAt} •{" "}
                    <strong className="text-[#12263A]">
                      {ref.priceInr !== null ? `₹${ref.priceInr.toLocaleString("en-IN")}` : "—"}
                    </strong>
                  </span>
                </div>
              ))}
            </div>
          )}

          <p className="text-[11px] text-[#5A6B7E]">
            {isWeb ? t.verificationDisclaimer : t.estimateNotOrderNote}
          </p>
        </div>
      </div>

      {/* Honest Representative Request Status */}
      {representativeRequested && (
        <div className="flex items-start gap-2 rounded-lg border border-[#B8E6CF] bg-[#E9F7F0] p-3 text-xs text-[#146C43]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {representativeMessage ||
              renderTemplate(t.representativeStatusHonest, { quoteRef: quote.quoteRef })}
          </span>
        </div>
      )}

      {/* Clean Wrapping CTA Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {isUnavailable ? (
          <>
            <Button
              size="sm"
              className="flex-1 min-w-[220px]"
              disabled={actionLoading || representativeRequested}
              onClick={onConnectRepresentative}
            >
              {actionLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PhoneCall className="h-3.5 w-3.5" />
              )}
              {actionLoading ? t.connectingRepresentative : t.connectRepresentative}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={downloadingPdf}
              onClick={() => void handleDownloadPdf()}
            >
              {downloadingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {downloadingPdf ? t.downloadingPdf : t.downloadSummary}
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              className="flex-1 min-w-[180px]"
              disabled={downloadingPdf}
              onClick={() => void handleDownloadPdf()}
            >
              {downloadingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {downloadingPdf ? t.downloadingPdf : t.downloadEstimate}
            </Button>
            <Button
              size="sm"
              variant="navy"
              className="flex-1 min-w-[220px]"
              disabled={actionLoading || representativeRequested}
              onClick={onConnectRepresentative}
            >
              {actionLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PhoneCall className="h-3.5 w-3.5" />
              )}
              {actionLoading ? t.connectingRepresentative : t.connectRepresentative}
            </Button>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onEditRequirements}>
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.editRequirements}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onStartNewQuote}>
          <RotateCcw className="h-3.5 w-3.5" />
          {t.startNewQuote}
        </Button>
      </div>
    </div>
  );
}
