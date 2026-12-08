import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Globe,
  Languages,
  Printer,
  TrendingUp,
} from "lucide-react";
import {
  TRANSLATIONS,
  type GeneratedQuote,
  type QuoteDraft,
  type SupportedLanguage,
} from "@factori/shared";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader } from "./ui/card";

export interface EstimateSlipProps {
  quote: GeneratedQuote;
  draft: QuoteDraft;
  language: SupportedLanguage;
  converted: boolean;
  loading: boolean;
  onAction: (
    action: "request_sample" | "confirm_order" | "upgrade_tier" | "record_request",
    targetQuantity?: number,
  ) => void;
}

export function EstimateSlip({
  quote,
  draft,
  language,
  converted,
  loading,
  onAction,
}: EstimateSlipProps) {
  const [viewEnglish, setViewEnglish] = React.useState(false);

  React.useEffect(() => {
    if (language === "English") setViewEnglish(false);
  }, [language]);

  const effectiveLang: SupportedLanguage =
    viewEnglish && language !== "English" ? "English" : language;
  const t = TRANSLATIONS[effectiveLang].estimate;
  const f = TRANSLATIONS[effectiveLang].fields;

  const isCatalogue = quote.pricingStatus === "catalogue_estimate";
  const isWeb = quote.pricingStatus === "indicative_web_estimate";
  const isUnavailable = quote.pricingStatus === "price_unavailable";

  const statusLabel = converted
    ? t.statusRecorded
    : isCatalogue
      ? t.statusCatalogue
      : isWeb
        ? t.statusWebIndicative
        : t.statusUnavailable;

  const sourceDesc = isCatalogue
    ? t.sourceCatalogueDesc
    : isWeb
      ? t.sourceWebDesc
      : t.sourceUnavailableDesc;

  const handlePrint = () => {
    const pricingRows = isUnavailable
      ? `<tr><td colspan="4">${t.unavailableMessage}</td></tr>`
      : `
        ${quote.lineItems
          .map(
            (li) =>
              `<tr>
                <td>${li.label}</td>
                <td>${li.quantity.toLocaleString("en-IN")}</td>
                <td>${li.unitPriceInr !== null ? `₹${li.unitPriceInr.toLocaleString("en-IN")}` : "—"}</td>
                <td>${li.totalInr !== null ? `₹${li.totalInr.toLocaleString("en-IN")}` : "—"}</td>
              </tr>`,
          )
          .join("")}
        ${
          isWeb && quote.priceRangeInr && quote.totalRangeInr
            ? `<tr><td colspan="3"><strong>${t.unitPriceRangeLabel}</strong></td><td><strong>₹${quote.priceRangeInr.min.toLocaleString("en-IN")} – ₹${quote.priceRangeInr.max.toLocaleString("en-IN")}</strong></td></tr>
               <tr><td colspan="3"><strong>${t.estimatedRangeTotalLabel}</strong></td><td><strong>₹${quote.totalRangeInr.min.toLocaleString("en-IN")} – ₹${quote.totalRangeInr.max.toLocaleString("en-IN")}</strong></td></tr>`
            : `<tr><td colspan="3"><strong>${t.subtotalLabel}</strong></td><td><strong>₹${(quote.subtotalInr ?? 0).toLocaleString("en-IN")}</strong></td></tr>`
        }
        ${
          isCatalogue && quote.gstAmountInr !== null && quote.gstAmountInr !== undefined
            ? `<tr><td colspan="3">${t.gstLabel} (${quote.gstPercent}%)</td><td>₹${quote.gstAmountInr.toLocaleString("en-IN")}</td></tr>`
            : ""
        }
        ${
          isCatalogue && quote.freightEstimateInr !== null && quote.freightEstimateInr !== undefined
            ? `<tr><td colspan="3">${t.freightLabel}</td><td>₹${quote.freightEstimateInr.toLocaleString("en-IN")}</td></tr>`
            : ""
        }
        ${
          isCatalogue && quote.totalInvestmentInr !== null
            ? `<tr class="total"><td colspan="3">${t.estimatedTotalLabel}</td><td>₹${quote.totalInvestmentInr.toLocaleString("en-IN")}</td></tr>`
            : ""
        }
      `;

    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Factori.com ${t.documentTitle} - ${quote.quoteRef}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 32px; color: #12263A; line-height: 1.5; }
            h1 { color: #0B2E4F; margin: 0 0 4px; font-size: 22px; }
            .meta { color: #5A6B7E; font-size: 13px; margin-bottom: 18px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 18px; }
            .box { border: 1px solid #E3E8EF; border-radius: 8px; padding: 12px; font-size: 13px; }
            .box h3 { margin: 0 0 8px; font-size: 13px; color: #0B2E4F; text-transform: uppercase; }
            table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
            th, td { border: 1px solid #E3E8EF; padding: 9px 10px; text-align: left; }
            th { background: #F5F7FA; color: #0B2E4F; }
            .total td { font-size: 15px; font-weight: 700; color: #0B2E4F; background: #F5F7FA; }
            .note { margin-top: 12px; padding: 10px; background: #FBF5E3; border: 1px solid #E3C860; border-radius: 6px; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>factori.com — ${t.documentTitle}</h1>
          <div class="meta"><strong>${t.quoteRef}:</strong> ${quote.quoteRef} • <strong>${statusLabel}</strong> • ${sourceDesc}</div>
          <div class="grid">
            <div class="box">
              <h3>${t.customerHeading}</h3>
              <div><strong>${f.name}:</strong> ${draft.name || "—"}</div>
              <div><strong>${f.email}:</strong> ${draft.email || "—"}</div>
              <div><strong>${f.phone}:</strong> ${draft.phoneCountryCode || "+91"} ${draft.phone || "—"}</div>
              <div><strong>${f.preferredLanguage}:</strong> ${draft.preferredLanguage}</div>
            </div>
            <div class="box">
              <h3>${t.productHeading}</h3>
              <div><strong>${f.category}:</strong> ${quote.category}</div>
              <div><strong>${f.product}:</strong> ${quote.skuMatched || quote.product}</div>
              <div><strong>${f.purposeOfProcurement}:</strong> ${draft.purposeOfProcurement || "—"}</div>
              <div><strong>${f.deliveryTimeline}:</strong> ${draft.deliveryTimeline || "—"} • ${draft.city || ""}, ${draft.state || ""}</div>
            </div>
          </div>
          <table>
            <thead>
              <tr><th>${t.itemSpecCol}</th><th>${t.qtyCol}</th><th>${t.unitPriceCol}</th><th>${t.totalCol}</th></tr>
            </thead>
            <tbody>${pricingRows}</tbody>
          </table>
          <div class="note">${isWeb ? t.verificationDisclaimer : t.estimateNotOrderNote}</div>
        </body>
      </html>
    `;
    const win = window.open("", "_blank", "width=860,height=720");
    if (win) {
      win.document.write(html);
      win.document.close();
      win.print();
    }
  };

  return (
    <Card className="mt-3 overflow-hidden border-[#0B2E4F]/20 bg-white shadow-md">
      <CardHeader className="bg-gradient-to-r from-[#0B2E4F] to-[#123B63] text-white">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#E3C860]">
              <FileText className="h-3.5 w-3.5" />
              <span>
                {t.documentTitle} • {quote.quoteRef}
              </span>
            </div>
            <h4 className="mt-1 text-base font-bold text-white">
              {quote.skuMatched || quote.product}
            </h4>
            <p className="text-[11px] text-[#C6D5E3]">{sourceDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isCatalogue && (
              <Badge variant="success">
                <Database className="h-3 w-3" />
                {statusLabel}
              </Badge>
            )}
            {isWeb && (
              <Badge variant="gold">
                <Globe className="h-3 w-3" />
                {statusLabel}
              </Badge>
            )}
            {isUnavailable && (
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900">
                <AlertTriangle className="h-3 w-3" />
                {statusLabel}
              </Badge>
            )}
            {language !== "English" && (
              <button
                type="button"
                onClick={() => setViewEnglish((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/20 cursor-pointer"
              >
                <Languages className="h-3 w-3" />
                {viewEnglish ? t.viewInLocal : t.viewInEnglish}
              </button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-4">
        {/* Customer & Product Summary Strip */}
        <div className="grid grid-cols-1 gap-2 rounded-lg border border-[#E3E8EF] bg-[#FAFBFC] p-3 text-xs sm:grid-cols-2">
          <div className="space-y-0.5">
            <div className="font-bold text-[#0B2E4F]">{t.customerHeading}</div>
            <div>
              <span className="text-[#5A6B7E]">{f.name}:</span> {draft.name || "—"}
            </div>
            <div>
              <span className="text-[#5A6B7E]">{f.email}:</span> {draft.email || "—"}
            </div>
            <div>
              <span className="text-[#5A6B7E]">{f.phone}:</span>{" "}
              {draft.phone ? `${draft.phoneCountryCode || "+91"} ${draft.phone}` : "—"}
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="font-bold text-[#0B2E4F]">{t.productHeading}</div>
            <div>
              <span className="text-[#5A6B7E]">{f.category}:</span> {quote.category}
            </div>
            <div>
              <span className="text-[#5A6B7E]">{f.purposeOfProcurement}:</span>{" "}
              {draft.purposeOfProcurement || "—"}
            </div>
            <div>
              <span className="text-[#5A6B7E]">{t.deliveryLabel}:</span>{" "}
              {draft.deliveryTimeline || "—"} • {draft.city || "—"}, {draft.state || "—"}
            </div>
          </div>
        </div>

        {/* Pricing Table or Unavailable Notice */}
        {isUnavailable ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {t.unavailableMessage}
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-[#E3E8EF]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F7FA] text-[#5A6B7E]">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t.itemSpecCol}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t.qtyCol}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t.unitPriceCol}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t.totalCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF]">
                {quote.lineItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-medium text-[#12263A]">{item.label}</td>
                    <td className="px-3 py-2 text-right">
                      {item.quantity.toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {item.unitPriceInr !== null
                        ? `₹${item.unitPriceInr.toLocaleString("en-IN")}`
                        : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {item.totalInr !== null ? `₹${item.totalInr.toLocaleString("en-IN")}` : "—"}
                    </td>
                  </tr>
                ))}

                {isWeb && quote.priceRangeInr && quote.totalRangeInr ? (
                  <>
                    <tr className="bg-[#FBF5E3]">
                      <td colSpan={3} className="px-3 py-2 font-semibold text-[#7A5D0B]">
                        {t.unitPriceRangeLabel}
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-[#7A5D0B]">
                        ₹{quote.priceRangeInr.min.toLocaleString("en-IN")} – ₹
                        {quote.priceRangeInr.max.toLocaleString("en-IN")}
                      </td>
                    </tr>
                    <tr className="bg-[#F5F7FA]">
                      <td colSpan={3} className="px-3 py-2.5 text-sm font-bold text-[#0B2E4F]">
                        {t.estimatedRangeTotalLabel}
                      </td>
                      <td className="px-3 py-2.5 text-right text-base font-extrabold text-[#FF5E14]">
                        ₹{quote.totalRangeInr.min.toLocaleString("en-IN")} – ₹
                        {quote.totalRangeInr.max.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  </>
                ) : (
                  <>
                    <tr className="bg-[#FAFBFC]">
                      <td colSpan={3} className="px-3 py-2 font-semibold text-[#0B2E4F]">
                        {t.subtotalLabel}
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-[#0B2E4F]">
                        ₹{(quote.subtotalInr ?? 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                    {isCatalogue &&
                      quote.gstAmountInr !== null &&
                      quote.gstAmountInr !== undefined && (
                        <tr className="bg-[#FAFBFC]">
                          <td colSpan={3} className="px-3 py-1.5 text-[#5A6B7E]">
                            {t.gstLabel} ({quote.gstPercent}%)
                          </td>
                          <td className="px-3 py-1.5 text-right font-medium">
                            ₹{quote.gstAmountInr.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      )}
                    {isCatalogue &&
                      quote.freightEstimateInr !== null &&
                      quote.freightEstimateInr !== undefined && (
                        <tr className="bg-[#FAFBFC]">
                          <td colSpan={3} className="px-3 py-1.5 text-[#5A6B7E]">
                            {t.freightLabel}
                          </td>
                          <td className="px-3 py-1.5 text-right font-medium">
                            ₹{quote.freightEstimateInr.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      )}
                    {isCatalogue && quote.totalInvestmentInr !== null && (
                      <tr className="bg-[#F5F7FA]">
                        <td colSpan={3} className="px-3 py-2.5 text-sm font-bold text-[#0B2E4F]">
                          {t.estimatedTotalLabel}
                        </td>
                        <td className="px-3 py-2.5 text-right text-base font-extrabold text-[#FF5E14]">
                          ₹{quote.totalInvestmentInr.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* External References */}
        {quote.externalReferences && quote.externalReferences.length > 0 && (
          <div className="space-y-1 rounded-lg border border-[#E3E8EF] bg-[#FAFBFC] p-2.5 text-xs">
            <div className="font-semibold text-[#0B2E4F]">{t.externalRefsHeading}</div>
            {quote.externalReferences.map((ref, idx) => (
              <div key={idx} className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#0B2E4F] underline hover:text-[#FF5E14]"
                >
                  <span>{ref.title}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <span className="text-[#5A6B7E]">
                  {ref.sourceName} • {ref.retrievedAt} •{" "}
                  <strong className="text-[#12263A]">
                    {ref.priceInr !== null ? `₹${ref.priceInr.toLocaleString("en-IN")}` : "—"}
                  </strong>
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Tier Upgrade Nudge (Catalogue only) */}
        {isCatalogue && quote.tierUpgrade && !converted && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3C860] bg-[#FBF5E3] px-3 py-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#7A5D0B]">
              <TrendingUp className="h-4 w-4 shrink-0 text-[#C9A227]" />
              <span>{quote.tierUpgrade.message}</span>
            </div>
            <Button
              size="sm"
              variant="gold"
              disabled={loading}
              onClick={() => onAction("upgrade_tier", quote.tierUpgrade?.targetQuantity)}
            >
              {t.editRequirements} ({quote.tierUpgrade.targetQuantity})
            </Button>
          </div>
        )}

        {/* Verification / Estimate Disclaimer */}
        <div className="rounded-lg bg-[#F5F7FA] px-3 py-2 text-[11px] text-[#5A6B7E]">
          {isWeb ? t.verificationDisclaimer : t.estimateNotOrderNote}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {converted ? (
            <div className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E9F7F0] py-2.5 text-xs font-bold text-[#146C43]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{t.statusRecorded}</span>
            </div>
          ) : (
            <Button
              className="flex-1"
              variant={isUnavailable ? "default" : "navy"}
              disabled={loading}
              onClick={() => onAction("record_request")}
            >
              {t.connectRepresentative}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handlePrint} type="button">
            <Printer className="h-3.5 w-3.5" />
            {isUnavailable ? t.downloadSummary : t.downloadEstimate}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
