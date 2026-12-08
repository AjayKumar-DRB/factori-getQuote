import {
  TRANSLATIONS,
  type GeneratedQuote,
  type QuoteDraft,
  type SupportedLanguage,
} from "@factori/shared";

interface InvoicePdfParams {
  quote: GeneratedQuote;
  draft: QuoteDraft;
  language: SupportedLanguage;
  generatedAt: string;
}

function formatInrAscii(value: number): string {
  return `INR ${value.toLocaleString("en-IN")}`;
}

function formatInrUnicode(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

async function generateEnglishVectorPdf(
  params: InvoicePdfParams,
  filename: string,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const { quote, draft, generatedAt } = params;
  const t = TRANSLATIONS.English;
  const est = t.estimate;
  const f = t.fields;

  const isCatalogue = quote.pricingStatus === "catalogue_estimate";
  const isWeb = quote.pricingStatus === "indicative_web_estimate";
  const isUnavailable = quote.pricingStatus === "price_unavailable";

  const statusText = isCatalogue
    ? est.statusCatalogue
    : isWeb
      ? est.statusWebIndicative
      : est.statusUnavailable;

  const sourceText = isCatalogue
    ? est.sourceCatalogueDesc
    : isWeb
      ? est.sourceWebDesc
      : est.sourceUnavailableDesc;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentW = pageW - margin * 2;
  let y = 20;

  // Header
  doc.setTextColor(17, 24, 39);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("FACTORI.COM", margin, y);

  doc.setFontSize(12);
  doc.text(
    isUnavailable ? "REQUIREMENT SUMMARY" : "QUOTATION ESTIMATE",
    pageW - margin,
    y,
    { align: "right" },
  );

  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  doc.text(`Estimate Ref: ${quote.quoteRef}`, margin, y);
  doc.text(
    `Date: ${generatedAt.slice(0, 10)}   |   Status: ${statusText}`,
    pageW - margin,
    y,
    { align: "right" },
  );

  y += 5;
  doc.setDrawColor(180, 188, 198);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  // Two-column details: Customer Information & Product Requirements
  const colGap = 10;
  const colW = (contentW - colGap) / 2;
  const rightX = margin + colW + colGap;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  doc.text(est.customerHeading.toUpperCase(), margin, y);
  doc.text(est.productHeading.toUpperCase(), rightX, y);
  y += 5;

  const leftRows: Array<[string, string]> = [
    [f.name, draft.name || "-"],
    [f.email, draft.email || "-"],
    [f.phone, draft.phone || "-"],
    [est.locationLabel, [draft.city, draft.state].filter(Boolean).join(", ") || "-"],
  ];

  const rightRows: Array<[string, string]> = [
    [f.category, quote.category || draft.category || "-"],
    [f.product, quote.skuMatched || quote.product || "-"],
    [f.purposeOfProcurement, draft.purposeOfProcurement || "-"],
    [f.deliveryTimeline, draft.deliveryTimeline || "-"],
  ];

  doc.setFontSize(8.5);
  let leftY = y;
  for (const [label, val] of leftRows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(75, 85, 99);
    doc.text(`${label}:`, margin, leftY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(17, 24, 39);
    const wrapped = doc.splitTextToSize(val, colW - 28);
    doc.text(wrapped, margin + 28, leftY);
    leftY += Math.max(5, wrapped.length * 4.2);
  }

  let rightY = y;
  for (const [label, val] of rightRows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(75, 85, 99);
    doc.text(`${label}:`, rightX, rightY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(17, 24, 39);
    const wrapped = doc.splitTextToSize(val, colW - 34);
    doc.text(wrapped, rightX + 34, rightY);
    rightY += Math.max(5, wrapped.length * 4.2);
  }

  y = Math.max(leftY, rightY) + 6;
  doc.setDrawColor(180, 188, 198);
  doc.line(margin, y, pageW - margin, y);
  y += 7;

  // Line-Item Invoice Table
  const colItemW = 86;
  const colQtyX = margin + colItemW + 18;
  const colUnitX = colQtyX + 36;
  const colAmtX = pageW - margin;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  doc.text(est.itemSpecCol, margin, y);
  doc.text(est.qtyCol, colQtyX, y, { align: "right" });
  doc.text(est.unitPriceCol, colUnitX, y, { align: "right" });
  doc.text(est.totalCol, colAmtX, y, { align: "right" });

  y += 3;
  doc.line(margin, y, pageW - margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const itemTitle = quote.skuMatched || quote.product || draft.category || "Item";
  const itemLines = doc.splitTextToSize(itemTitle, colItemW);
  doc.text(itemLines, margin, y);
  doc.text(quote.quantity.toLocaleString("en-IN"), colQtyX, y, { align: "right" });

  if (isCatalogue && quote.unitPriceInr !== null && quote.subtotalInr !== null) {
    doc.text(formatInrAscii(quote.unitPriceInr), colUnitX, y, { align: "right" });
    doc.text(formatInrAscii(quote.subtotalInr), colAmtX, y, { align: "right" });
  } else if (isWeb && quote.priceRangeInr && quote.totalRangeInr) {
    doc.text(
      `${formatInrAscii(quote.priceRangeInr.min)} - ${quote.priceRangeInr.max.toLocaleString("en-IN")}`,
      colUnitX,
      y,
      { align: "right" },
    );
    doc.text(
      `${formatInrAscii(quote.totalRangeInr.min)} - ${quote.totalRangeInr.max.toLocaleString("en-IN")}`,
      colAmtX,
      y,
      { align: "right" },
    );
  } else {
    doc.text("Pending", colUnitX, y, { align: "right" });
    doc.text("Pending", colAmtX, y, { align: "right" });
  }

  y += Math.max(8, itemLines.length * 4.5 + 3);
  doc.setDrawColor(210, 215, 222);
  doc.line(margin, y, pageW - margin, y);
  y += 7;

  // Totals breakdown rows (for catalogue or web estimate)
  const labelX = pageW - margin - 82;
  if (isCatalogue) {
    const summaryRows: Array<[string, string, boolean?]> = [
      ["Subtotal (Unit Price x Qty)", formatInrAscii(quote.subtotalInr ?? 0)],
    ];
    if (quote.gstAmountInr !== null && quote.gstAmountInr !== undefined) {
      summaryRows.push([
        `GST (${quote.gstPercent ?? 12}%)`,
        formatInrAscii(quote.gstAmountInr),
      ]);
    }
    if (quote.freightEstimateInr !== null && quote.freightEstimateInr !== undefined) {
      summaryRows.push(["Estimated Freight", formatInrAscii(quote.freightEstimateInr)]);
    }
    if (quote.totalInvestmentInr !== null && quote.totalInvestmentInr !== undefined) {
      summaryRows.push(["Estimated Total", formatInrAscii(quote.totalInvestmentInr), true]);
    }

    for (const [label, value, isTotal] of summaryRows) {
      if (isTotal) {
        doc.setDrawColor(120, 128, 138);
        doc.line(labelX, y - 3.5, colAmtX, y - 3.5);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
      } else {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
      }
      doc.setTextColor(17, 24, 39);
      doc.text(label, labelX, y);
      doc.text(value, colAmtX, y, { align: "right" });
      y += isTotal ? 7 : 5.5;
    }
  } else if (isWeb && quote.totalRangeInr) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(est.estimatedRangeTotalLabel, labelX, y);
    doc.text(
      `${formatInrAscii(quote.totalRangeInr.min)} - ${formatInrAscii(quote.totalRangeInr.max)}`,
      colAmtX,
      y,
      { align: "right" },
    );
    y += 7;
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(55, 65, 81);
    const unavailableLines = doc.splitTextToSize(est.unavailableMessage, contentW);
    doc.text(unavailableLines, margin, y);
    y += unavailableLines.length * 4.5 + 4;
  }

  // Source + external references
  y += 4;
  doc.setDrawColor(210, 215, 222);
  doc.line(margin, y, pageW - margin, y);
  y += 6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(75, 85, 99);
  doc.text(`${est.pricingSourceLabel}:`, margin, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(17, 24, 39);
  const sourceLines = doc.splitTextToSize(`${sourceText}  |  Currency: INR`, contentW - 34);
  doc.text(sourceLines, margin + 34, y);
  y += Math.max(6, sourceLines.length * 4.2 + 2);

  if (quote.externalReferences && quote.externalReferences.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(75, 85, 99);
    doc.text(est.externalRefsHeading, margin, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    for (const ref of quote.externalReferences.slice(0, 3)) {
      const priceStr = ref.priceInr !== null ? formatInrAscii(ref.priceInr) : "-";
      const line = `${ref.title} (${priceStr}, ${ref.retrievedAt}) - ${ref.url}`;
      const wrapped = doc.splitTextToSize(line, contentW);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4 + 1;
    }
    y += 2;
  }

  // Footer note
  y = Math.max(y + 6, 268);
  doc.setDrawColor(210, 215, 222);
  doc.line(margin, y, pageW - margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  const footerText = isWeb ? est.verificationDisclaimer : est.estimateNotOrderNote;
  doc.text(doc.splitTextToSize(footerText, contentW), margin, y);

  doc.save(filename);
}

async function generateLocalizedCanvasPdf(
  params: InvoicePdfParams,
  filename: string,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const { quote, draft, language, generatedAt } = params;
  const t = TRANSLATIONS[language];
  const est = t.estimate;
  const f = t.fields;

  const isCatalogue = quote.pricingStatus === "catalogue_estimate";
  const isWeb = quote.pricingStatus === "indicative_web_estimate";
  const isUnavailable = quote.pricingStatus === "price_unavailable";

  const statusText = isCatalogue
    ? est.statusCatalogue
    : isWeb
      ? est.statusWebIndicative
      : est.statusUnavailable;

  const sourceText = isCatalogue
    ? est.sourceCatalogueDesc
    : isWeb
      ? est.sourceWebDesc
      : est.sourceUnavailableDesc;

  const width = 1240;
  const height = 1754;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  const fontStack = 'system-ui, "Nirmala UI", "Segoe UI", sans-serif';
  const margin = 80;
  const contentW = width - margin * 2;
  let y = 100;

  const drawLine = (yPos: number, color = "#cbd5e1", lineW = 1.5, x1 = margin, x2 = width - margin) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(x1, yPos);
    ctx.lineTo(x2, yPos);
    ctx.stroke();
  };

  // Header
  ctx.fillStyle = "#111827";
  ctx.font = `700 32px ${fontStack}`;
  ctx.textAlign = "left";
  ctx.fillText("FACTORI.COM", margin, y);

  ctx.textAlign = "right";
  ctx.font = `700 28px ${fontStack}`;
  ctx.fillText(isUnavailable ? est.summaryDocTitle : est.documentTitle, width - margin, y);

  y += 38;
  ctx.fillStyle = "#4b5563";
  ctx.font = `400 20px ${fontStack}`;
  ctx.textAlign = "left";
  ctx.fillText(`${est.quoteRef}: ${quote.quoteRef}`, margin, y);
  ctx.textAlign = "right";
  ctx.fillText(
    `${est.generatedDateLabel}: ${generatedAt.slice(0, 10)}  |  ${statusText}`,
    width - margin,
    y,
  );

  y += 26;
  drawLine(y, "#94a3b8", 2);
  y += 44;

  // Customer & Requirements two columns
  const colGap = 50;
  const colW = (contentW - colGap) / 2;
  const rightX = margin + colW + colGap;

  ctx.fillStyle = "#111827";
  ctx.font = `700 21px ${fontStack}`;
  ctx.textAlign = "left";
  ctx.fillText(est.customerHeading, margin, y);
  ctx.fillText(est.productHeading, rightX, y);
  y += 34;

  const leftRows: Array<[string, string]> = [
    [f.name, draft.name || "-"],
    [f.email, draft.email || "-"],
    [f.phone, draft.phone || "-"],
    [est.locationLabel, [draft.city, draft.state].filter(Boolean).join(", ") || "-"],
  ];

  const rightRows: Array<[string, string]> = [
    [f.category, quote.category || draft.category || "-"],
    [f.product, quote.skuMatched || quote.product || "-"],
    [f.purposeOfProcurement, draft.purposeOfProcurement || "-"],
    [f.deliveryTimeline, draft.deliveryTimeline || "-"],
  ];

  let leftY = y;
  ctx.font = `400 19px ${fontStack}`;
  for (const [label, val] of leftRows) {
    ctx.fillStyle = "#4b5563";
    ctx.fillText(`${label}: `, margin, leftY);
    const labelW = ctx.measureText(`${label}: `).width;
    ctx.fillStyle = "#111827";
    const lines = wrapCanvasText(ctx, val, Math.max(120, colW - labelW));
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], margin + (i === 0 ? labelW : 20), leftY + i * 26);
    }
    leftY += Math.max(30, lines.length * 26 + 4);
  }

  let rightY = y;
  for (const [label, val] of rightRows) {
    ctx.fillStyle = "#4b5563";
    ctx.fillText(`${label}: `, rightX, rightY);
    const labelW = ctx.measureText(`${label}: `).width;
    ctx.fillStyle = "#111827";
    const lines = wrapCanvasText(ctx, val, Math.max(120, colW - labelW));
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], rightX + (i === 0 ? labelW : 20), rightY + i * 26);
    }
    rightY += Math.max(30, lines.length * 26 + 4);
  }

  y = Math.max(leftY, rightY) + 26;
  drawLine(y, "#94a3b8", 2);
  y += 38;

  // Table headers
  const qtyX = margin + 620;
  const unitX = margin + 840;
  const totalX = width - margin;

  ctx.fillStyle = "#111827";
  ctx.font = `700 20px ${fontStack}`;
  ctx.textAlign = "left";
  ctx.fillText(est.itemSpecCol, margin, y);
  ctx.textAlign = "right";
  ctx.fillText(est.qtyCol, qtyX, y);
  ctx.fillText(est.unitPriceCol, unitX, y);
  ctx.fillText(est.totalCol, totalX, y);

  y += 18;
  drawLine(y, "#cbd5e1", 1.5);
  y += 34;

  // Item Row
  ctx.font = `400 20px ${fontStack}`;
  ctx.textAlign = "left";
  const itemLines = wrapCanvasText(
    ctx,
    quote.skuMatched || quote.product || draft.category || "-",
    500,
  );
  for (let i = 0; i < itemLines.length; i++) {
    ctx.fillText(itemLines[i], margin, y + i * 26);
  }

  ctx.textAlign = "right";
  ctx.fillText(quote.quantity.toLocaleString("en-IN"), qtyX, y);

  if (isCatalogue && quote.unitPriceInr !== null && quote.subtotalInr !== null) {
    ctx.fillText(formatInrUnicode(quote.unitPriceInr), unitX, y);
    ctx.fillText(formatInrUnicode(quote.subtotalInr), totalX, y);
  } else if (isWeb && quote.priceRangeInr && quote.totalRangeInr) {
    ctx.fillText(
      `${formatInrUnicode(quote.priceRangeInr.min)}–${quote.priceRangeInr.max.toLocaleString("en-IN")}`,
      unitX,
      y,
    );
    ctx.fillText(
      `${formatInrUnicode(quote.totalRangeInr.min)}–${quote.totalRangeInr.max.toLocaleString("en-IN")}`,
      totalX,
      y,
    );
  } else {
    ctx.fillText("-", unitX, y);
    ctx.fillText("-", totalX, y);
  }

  y += Math.max(44, itemLines.length * 26 + 18);
  drawLine(y, "#cbd5e1", 1.5);
  y += 38;

  // Totals
  const summaryLabelX = margin + 520;
  if (isCatalogue) {
    const summaryRows: Array<[string, string, boolean?]> = [
      [est.subtotalLabel, formatInrUnicode(quote.subtotalInr ?? 0)],
    ];
    if (quote.gstAmountInr !== null && quote.gstAmountInr !== undefined) {
      summaryRows.push([
        `${est.gstLabel} (${quote.gstPercent}%)`,
        formatInrUnicode(quote.gstAmountInr),
      ]);
    }
    if (quote.freightEstimateInr !== null && quote.freightEstimateInr !== undefined) {
      summaryRows.push([est.freightLabel, formatInrUnicode(quote.freightEstimateInr)]);
    }
    if (quote.totalInvestmentInr !== null && quote.totalInvestmentInr !== undefined) {
      summaryRows.push([est.estimatedTotalLabel, formatInrUnicode(quote.totalInvestmentInr), true]);
    }

    for (const [label, value, isTotal] of summaryRows) {
      if (isTotal) {
        drawLine(y - 22, "#64748b", 2, summaryLabelX, totalX);
        ctx.font = `700 22px ${fontStack}`;
      } else {
        ctx.font = `400 20px ${fontStack}`;
      }
      ctx.fillStyle = "#111827";
      ctx.textAlign = "left";
      ctx.fillText(label, summaryLabelX, y);
      ctx.textAlign = "right";
      ctx.fillText(value, totalX, y);
      y += isTotal ? 42 : 34;
    }
  } else if (isWeb && quote.totalRangeInr) {
    ctx.font = `700 21px ${fontStack}`;
    ctx.textAlign = "left";
    ctx.fillText(est.estimatedRangeTotalLabel, summaryLabelX, y);
    ctx.textAlign = "right";
    ctx.fillText(
      `${formatInrUnicode(quote.totalRangeInr.min)} – ${formatInrUnicode(quote.totalRangeInr.max)}`,
      totalX,
      y,
    );
    y += 42;
  } else {
    ctx.font = `400 19px ${fontStack}`;
    ctx.textAlign = "left";
    ctx.fillStyle = "#374151";
    for (const line of wrapCanvasText(ctx, est.unavailableMessage, contentW)) {
      ctx.fillText(line, margin, y);
      y += 28;
    }
  }

  y += 24;
  drawLine(y, "#e2e8f0", 1.5);
  y += 32;
  ctx.textAlign = "left";
  ctx.font = `400 18px ${fontStack}`;
  ctx.fillStyle = "#4b5563";
  for (const line of wrapCanvasText(ctx, `${est.pricingSourceLabel}: ${sourceText}`, contentW)) {
    ctx.fillText(line, margin, y);
    y += 26;
  }

  // Footer
  y = height - 110;
  drawLine(y, "#cbd5e1", 1.5);
  y += 32;
  ctx.font = `400 17px ${fontStack}`;
  ctx.fillStyle = "#6b7280";
  const footerMsg = isWeb ? est.verificationDisclaimer : est.estimateNotOrderNote;
  for (const line of wrapCanvasText(ctx, footerMsg, contentW)) {
    ctx.fillText(line, margin, y);
    y += 24;
  }

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const dataUrl = canvas.toDataURL("image/png");
  pdf.addImage(
    dataUrl,
    "PNG",
    0,
    0,
    pdf.internal.pageSize.getWidth(),
    pdf.internal.pageSize.getHeight(),
  );
  pdf.save(filename);
}

export async function downloadPlainInvoicePdf(params: InvoicePdfParams): Promise<void> {
  const prefix =
    params.quote.pricingStatus === "price_unavailable"
      ? "Factori-Summary"
      : "Factori-Estimate";
  const filename = `${prefix}-${params.quote.quoteRef}.pdf`;

  if (params.language === "English") {
    await generateEnglishVectorPdf(params, filename);
    return;
  }
  await generateLocalizedCanvasPdf(params, filename);
}
