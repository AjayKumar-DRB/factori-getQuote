import {
  TRANSLATIONS,
  renderLocalizedPrompt,
  type ChatMessage,
  type SupportedLanguage,
} from "@factori/shared";
import { generateTextWithFallback } from "../lib/llm.js";

function rebuildTemplatedContent(
  msg: ChatMessage,
  targetLang: SupportedLanguage,
): string | undefined {
  if (!msg.localizationKey) return undefined;
  const t = TRANSLATIONS[targetLang];

  if (msg.localizationKey === "askContactPrefix") {
    const rawKeys = msg.localizationParams?.fieldKeys;
    if (typeof rawKeys === "string" && rawKeys.trim()) {
      const labels = rawKeys
        .split(",")
        .map((k) => t.fields[k.trim() as keyof typeof t.fields])
        .filter(Boolean);
      if (labels.length > 0) {
        return `${t.prompts.askContactPrefix} **${labels.join(", ")}**.`;
      }
    }
    if (msg.localizationParams?.fields) {
      return `${t.prompts.askContactPrefix} **${msg.localizationParams.fields}**.`;
    }
  }
  if (msg.localizationKey === "confirmAmbiguityPrefix" && msg.localizationParams?.value) {
    return `${t.prompts.confirmAmbiguityPrefix} **${msg.localizationParams.value}**?`;
  }
  return renderLocalizedPrompt(targetLang, msg.localizationKey, msg.localizationParams);
}

export async function localizeHistoryForLanguage(
  messages: ChatMessage[],
  targetLang: SupportedLanguage,
): Promise<ChatMessage[]> {
  const result: ChatMessage[] = [];

  for (const msg of messages) {
    // Rule: Preserve customer's original messages untouched
    if (msg.role === "user") {
      result.push(msg);
      continue;
    }

    // Check cached translation for this language
    if (msg.translatedContents?.[targetLang]) {
      result.push({
        ...msg,
        content: msg.translatedContents[targetLang],
      });
      continue;
    }

    // Re-render templated deterministic prompts instantaneously
    const templated = rebuildTemplatedContent(msg, targetLang);
    if (templated) {
      result.push({
        ...msg,
        content: templated,
        translatedContents: {
          ...(msg.translatedContents ?? {}),
          [targetLang]: templated,
        },
      });
      continue;
    }

    // Translate free-form assistant message via Gemini while preserving SKUs, emails, numbers, and quote refs
    const { text: translated } = await generateTextWithFallback({
      systemInstruction: `Translate this Factori.com procurement assistant message into ${targetLang} (${targetLang === "Tamil" ? "தமிழ்" : targetLang === "Hindi" ? "हिन्दी" : "English"}).
Preserve all quote reference IDs (FAC-Q-...), product names, SKUs, email addresses, phone numbers, URLs, numeric quantities, and ₹ currency values verbatim. Preserve **bold** and *italic* Markdown formatting.`,
      userPrompt: msg.content,
      fallback: () => msg.content,
    });

    result.push({
      ...msg,
      content: translated,
      translatedContents: {
        ...(msg.translatedContents ?? {}),
        [targetLang]: translated,
      },
    });
  }

  return result;
}
