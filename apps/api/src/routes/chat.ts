import { Router } from "express";
import { randomUUID } from "node:crypto";
import {
  ChatRequestSchema,
  LanguageSwitchRequestSchema,
  MIN_ORDER_QUANTITY,
  QuoteDraftSchema,
  TRANSLATIONS,
  type ChatMessage,
  type ChatResponse,
  type GeneratedQuote,
  type QuoteDraft,
  type WorkflowStage,
} from "@factori/shared";
import { prisma } from "../db/client.js";
import {
  computeMissingFields,
  extractFieldsHeuristically,
  runGatheringTurn,
} from "../agents/gatheringAgent.js";
import { generateQuoteFromDraft } from "../services/quoteEngine.js";
import { presentQuoteAsCmo } from "../agents/cmoPresenter.js";
import { localizeHistoryForLanguage } from "../services/translateMessages.js";
import { generateStructuredJson } from "../lib/llm.js";
import { buildSlotExtractorSystemPrompt } from "../agents/instructions.js";

export const chatRouter = Router();

chatRouter.post("/language", async (req, res) => {
  const parsed = LanguageSwitchRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid language request", details: parsed.error.flatten() });
  }

  const { sessionId, language } = parsed.data;
  if (!sessionId) {
    return res.json({ language, messages: [] });
  }

  try {
    const session = await prisma.quoteSession.findUnique({ where: { id: sessionId } });
    if (!session) {
      return res.status(404).json({ error: "Quote session not found" });
    }

    const currentDraft: QuoteDraft = {
      ...(session.draft as unknown as QuoteDraft),
      preferredLanguage: language,
    };
    const rawMessages = session.messages as unknown as ChatMessage[];
    const localizedMessages = await localizeHistoryForLanguage(rawMessages, language);

    const updated = await prisma.quoteSession.update({
      where: { id: session.id },
      data: {
        language,
        draft: currentDraft as unknown as object,
        messages: localizedMessages as unknown as object,
      },
    });

    return res.json({
      sessionId: updated.id,
      stage: updated.stage,
      draft: currentDraft,
      quote: updated.quote ?? undefined,
      messages: localizedMessages,
    });
  } catch (error) {
    console.error("[POST /api/chat/language error]:", error);
    return res.status(500).json({
      error: "Failed to switch language",
      message: error instanceof Error ? error.message : "DB error",
    });
  }
});

chatRouter.post("/", async (req, res) => {
  const parsed = ChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid chat request", details: parsed.error.flatten() });
  }

  const { sessionId, message, modality, preferredLanguage, draftPatch } = parsed.data;
  const now = new Date().toISOString();

  try {
    const session = sessionId
      ? await prisma.quoteSession.findUnique({ where: { id: sessionId } })
      : null;

    const initialDraft: QuoteDraft = QuoteDraftSchema.parse({
      preferredLanguage: preferredLanguage || "English",
    });

    let currentDraft: QuoteDraft = session
      ? (session.draft as unknown as QuoteDraft)
      : initialDraft;

    const previousLang = currentDraft.preferredLanguage || "English";
    if (preferredLanguage) {
      currentDraft = { ...currentDraft, preferredLanguage };
    }
    if (draftPatch) {
      currentDraft = { ...currentDraft, ...draftPatch };
    }

    let stage: WorkflowStage = session
      ? (session.stage as WorkflowStage)
      : "gathering";

    let history: ChatMessage[] = session
      ? (session.messages as unknown as ChatMessage[])
      : [];

    const userMsg: ChatMessage = {
      id: randomUUID(),
      role: "user",
      content: message,
      createdAt: now,
      modality,
      stage,
    };

    let nextHistory = [...history, userMsg];
    const statusEvents: string[] = [];
    let currentQuote: GeneratedQuote | undefined = session?.quote
      ? (session.quote as unknown as GeneratedQuote)
      : undefined;
    let replyMsg: ChatMessage;

    if (stage === "gathering") {
      const gathered = await runGatheringTurn({
        message,
        currentDraft,
        history: nextHistory,
        modality,
        draftPatch,
      });

      currentDraft = gathered.updatedDraft;
      const activeLang = currentDraft.preferredLanguage || "English";

      if (activeLang !== previousLang || gathered.languageChangedTo) {
        nextHistory = await localizeHistoryForLanguage(nextHistory, activeLang);
      }

      if (gathered.readyToGenerate) {
        statusEvents.push("All 11 procurement details collected.");
        const gen = await generateQuoteFromDraft(currentDraft);
        currentQuote = gen.quote;
        statusEvents.push(...gen.statusEvents);

        const narration = await presentQuoteAsCmo({
          draft: currentDraft,
          quote: currentQuote,
          history: nextHistory,
        });

        stage = "presenting";
        replyMsg = {
          id: randomUUID(),
          role: "assistant",
          content: narration.text,
          createdAt: new Date().toISOString(),
          modality,
          stage,
          localizationKey: narration.localizationKey,
          localizationParams: narration.localizationParams,
          quote: currentQuote,
          statusEvents,
        };
      } else {
        replyMsg = {
          id: randomUUID(),
          role: "assistant",
          content: gathered.assistantReply,
          createdAt: new Date().toISOString(),
          modality,
          stage: "gathering",
          localizationKey: gathered.localizationKey,
          localizationParams: gathered.localizationParams,
          quickControl: gathered.quickControl,
        };
      }
    } else {
      // Presenting / Post-quote turn: support natural-language requirement edits, recalculation, AND mid-session language switching
      const { patch: followUpPatch, explicitLanguage, invalidQuantity } =
        extractFieldsHeuristically(message, currentDraft, draftPatch, {
          allowUnlabelledName: false,
          forceEditMode: true,
        });
      const mergedPatch: Partial<QuoteDraft> = { ...followUpPatch, ...draftPatch };

      // Ignore spurious name overwrites during post-quote chat
      if (currentDraft.name && followUpPatch.name && !/\bname\b/i.test(message)) {
        delete mergedPatch.name;
      }

      const recalculationKeys: Array<keyof QuoteDraft> = [
        "category",
        "product",
        "quantity",
        "purposeOfProcurement",
        "customizationType",
        "state",
        "city",
        "deliveryTimeline",
        "referenceUrl",
      ];

      let editInvalidQty = invalidQuantity;
      const heuristicChanged = recalculationKeys.some(
        (k) => mergedPatch[k] !== undefined && mergedPatch[k] !== currentDraft[k],
      );

      // If heuristics did not catch a subtle edit phrase (e.g. "navy blue hoodies"), check LLM slot extractor
      if (!heuristicChanged && !explicitLanguage && editInvalidQty === undefined && !draftPatch) {
        const { data: llmEdit, usedAi } = await generateStructuredJson<{
          extracted: Partial<QuoteDraft>;
          isCorrection?: boolean;
        }>({
          systemInstruction: buildSlotExtractorSystemPrompt(
            currentDraft.preferredLanguage || "English",
          ),
          userPrompt: `Current Draft JSON:\n${JSON.stringify(currentDraft, null, 2)}\n\nLatest Customer Message:\n${message}`,
          fallback: () => ({ extracted: {}, isCorrection: false }),
        });

        if (usedAi && llmEdit?.extracted) {
          for (const key of recalculationKeys) {
            const val = llmEdit.extracted[key];
            if (val === undefined || val === null || val === "") continue;
            if (key === "quantity") {
              const num = Number(val);
              if (Number.isNaN(num)) continue;
              if (num < MIN_ORDER_QUANTITY) {
                editInvalidQty = num;
                continue;
              }
              if (num !== currentDraft.quantity) mergedPatch.quantity = num;
              continue;
            }
            if (val !== currentDraft[key]) {
              (mergedPatch as Record<string, unknown>)[key] = val;
            }
          }
        }
      }

      const activeLang = mergedPatch.preferredLanguage || currentDraft.preferredLanguage || "English";
      if (activeLang !== previousLang || explicitLanguage) {
        currentDraft = { ...currentDraft, preferredLanguage: activeLang };
        nextHistory = await localizeHistoryForLanguage(nextHistory, activeLang);
      }

      if (editInvalidQty !== undefined && !draftPatch?.quantity) {
        const tLang = TRANSLATIONS[activeLang];
        replyMsg = {
          id: randomUUID(),
          role: "assistant",
          content: tLang.prompts.askInvalidQuantity,
          createdAt: new Date().toISOString(),
          modality,
          stage,
          localizationKey: "askInvalidQuantity",
          quickControl: {
            type: "quantity_chips",
            field: "quantity",
            label: tLang.quickLabels.orderQuantity,
            options: ["100", "250", "500", "1000", "2500"],
          },
        };
      } else {
        const needsRecalc =
          recalculationKeys.some(
            (k) => mergedPatch[k] !== undefined && mergedPatch[k] !== currentDraft[k],
          ) || !currentQuote;

        if (needsRecalc) {
          currentDraft = { ...currentDraft, ...mergedPatch };
          stage = "presenting";
          statusEvents.push("Recalculating estimate with updated requirements...");
          const gen = await generateQuoteFromDraft(currentDraft);
          currentQuote = gen.quote;
          statusEvents.push(...gen.statusEvents);
        }

        if (!currentQuote) {
          const gen = await generateQuoteFromDraft(currentDraft);
          currentQuote = gen.quote;
        }

        const narration = await presentQuoteAsCmo({
          draft: currentDraft,
          quote: currentQuote,
          followUpMessage: needsRecalc && !explicitLanguage ? undefined : message,
          history: nextHistory,
        });

        replyMsg = {
          id: randomUUID(),
          role: "assistant",
          content: narration.text,
          createdAt: new Date().toISOString(),
          modality,
          stage,
          localizationKey: narration.localizationKey,
          localizationParams: narration.localizationParams,
          quote: needsRecalc ? currentQuote : undefined,
          statusEvents: statusEvents.length ? statusEvents : undefined,
        };
      }
    }

    const updatedMessages = [...nextHistory, replyMsg];

    const saved = session
      ? await prisma.quoteSession.update({
          where: { id: session.id },
          data: {
            stage,
            language: currentDraft.preferredLanguage || "English",
            draft: currentDraft as unknown as object,
            quote: currentQuote ? (currentQuote as unknown as object) : undefined,
            quoteRef: currentQuote?.quoteRef ?? session.quoteRef,
            messages: updatedMessages as unknown as object,
            leadEmail: currentDraft.email ?? session.leadEmail,
            leadPhone: currentDraft.phone ?? session.leadPhone,
          },
        })
      : await prisma.quoteSession.create({
          data: {
            stage,
            language: currentDraft.preferredLanguage || "English",
            draft: currentDraft as unknown as object,
            quote: currentQuote ? (currentQuote as unknown as object) : undefined,
            quoteRef: currentQuote?.quoteRef,
            messages: updatedMessages as unknown as object,
            leadEmail: currentDraft.email,
            leadPhone: currentDraft.phone,
          },
        });

    const responsePayload: ChatResponse = {
      sessionId: saved.id,
      stage,
      draft: currentDraft,
      missingFields: stage === "gathering" ? computeMissingFields(currentDraft) : [],
      quote: currentQuote,
      reply: replyMsg,
      messages: updatedMessages,
      statusEvents,
    };

    return res.json(responsePayload);
  } catch (error) {
    console.error("[POST /api/chat error]:", error);
    return res.status(500).json({
      error: "Failed to process quote conversation",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});
