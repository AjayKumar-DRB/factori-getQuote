import { Router } from "express";
import { randomUUID } from "node:crypto";
import {
  ConversionActionSchema,
  TRANSLATIONS,
  renderLocalizedPrompt,
  type ChatMessage,
  type ChatResponse,
  type GeneratedQuote,
  type QuoteDraft,
  type WorkflowStage,
} from "@factori/shared";
import { prisma } from "../db/client.js";
import { generateQuoteFromDraft } from "../services/quoteEngine.js";
import { presentQuoteAsCmo } from "../agents/cmoPresenter.js";

export const quotesRouter = Router();

quotesRouter.get("/catalog/summary", async (_req, res) => {
  try {
    const items = await prisma.catalogItem.findMany({
      select: {
        id: true,
        category: true,
        skuName: true,
        basePriceInr: true,
        moqReady: true,
        moqContract: true,
        isReadyToShip: true,
      },
      orderBy: { category: "asc" },
    });
    return res.json({ count: items.length, items });
  } catch (error) {
    return res.status(500).json({
      error: "Failed to fetch catalog summary",
      message: error instanceof Error ? error.message : "DB error",
    });
  }
});

quotesRouter.get("/:sessionId", async (req, res) => {
  try {
    const session = await prisma.quoteSession.findUnique({
      where: { id: req.params.sessionId },
    });
    if (!session) return res.status(404).json({ error: "Quote session not found" });
    return res.json(session);
  } catch (error) {
    return res.status(500).json({
      error: "Failed to load session",
      message: error instanceof Error ? error.message : "DB error",
    });
  }
});

quotesRouter.post("/:sessionId/convert", async (req, res) => {
  const parsed = ConversionActionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid conversion action", details: parsed.error.flatten() });
  }

  try {
    const session = await prisma.quoteSession.findUnique({
      where: { id: req.params.sessionId },
    });
    if (!session) {
      return res.status(404).json({ error: "Quote session not found" });
    }

    let draft = session.draft as unknown as QuoteDraft;
    let quote = session.quote as unknown as GeneratedQuote | null;
    const history = session.messages as unknown as ChatMessage[];
    let stage: WorkflowStage = session.stage as WorkflowStage;
    const statusEvents: string[] = [];

    if (parsed.data.action === "upgrade_tier") {
      const nextQty =
        parsed.data.targetQuantity ||
        quote?.tierUpgrade?.targetQuantity ||
        (draft.quantity ?? 100) * 2;
      draft = { ...draft, quantity: nextQty };
      const gen = await generateQuoteFromDraft(draft);
      quote = gen.quote;
      statusEvents.push(...gen.statusEvents);
      const narration = await presentQuoteAsCmo({
        draft,
        quote,
        history,
      });

      const replyMsg: ChatMessage = {
        id: randomUUID(),
        role: "assistant",
        content: narration.text,
        createdAt: new Date().toISOString(),
        modality: "chat",
        stage: "presenting",
        localizationKey: narration.localizationKey,
        localizationParams: narration.localizationParams,
        quote,
        statusEvents,
      };

      const updatedMessages = [...history, replyMsg];
      const updated = await prisma.quoteSession.update({
        where: { id: session.id },
        data: {
          draft: draft as unknown as object,
          quote: quote as unknown as object,
          quoteRef: quote.quoteRef,
          messages: updatedMessages as unknown as object,
        },
      });

      const response: ChatResponse = {
        sessionId: updated.id,
        stage: "presenting",
        draft,
        missingFields: [],
        quote,
        reply: replyMsg,
        messages: updatedMessages,
        statusEvents,
      };
      return res.json(response);
    }

    const action = parsed.data.action;
    const isRep = action === "connect_representative";
    const newStatus = isRep
      ? "REPRESENTATIVE_REQUESTED"
      : action === "request_sample"
        ? "SAMPLE_REQUESTED"
        : action === "confirm_order"
          ? "QUOTATION_SUBMITTED"
          : "REQUEST_RECORDED";

    stage = "converted";
    const lang = draft.preferredLanguage || "English";
    const contact = draft.email || draft.phone || "your contact details";
    const quoteRef = quote?.quoteRef || "FAC-REQ";
    const params = { quoteRef, contact };

    const promptKey = isRep ? "representativeRecordedReply" : "requestRecordedReply";
    const replyText =
      renderLocalizedPrompt(lang, promptKey, params) ||
      TRANSLATIONS.English.prompts[promptKey];

    const replyMsg: ChatMessage = {
      id: randomUUID(),
      role: "assistant",
      content: replyText,
      createdAt: new Date().toISOString(),
      modality: "chat",
      stage,
      localizationKey: promptKey,
      localizationParams: params,
    };

    const updatedMessages = [...history, replyMsg];
    const updated = await prisma.quoteSession.update({
      where: { id: session.id },
      data: {
        stage,
        status: newStatus,
        convertedAction: action,
        messages: updatedMessages as unknown as object,
      },
    });

    return res.json({
      sessionId: updated.id,
      stage,
      draft,
      missingFields: [],
      quote: quote ?? undefined,
      reply: replyMsg,
      messages: updatedMessages,
      representativeStatus: isRep ? "AWAITING_CRM_INTEGRATION" : newStatus,
      statusEvents: [`Quotation status updated to ${newStatus}`],
    });
  } catch (error) {
    console.error("[POST /api/quotes/:id/convert error]:", error);
    return res.status(500).json({
      error: "Failed to record quotation action",
      message: error instanceof Error ? error.message : "DB error",
    });
  }
});
