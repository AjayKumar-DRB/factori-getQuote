import { GoogleGenAI } from "@google/genai";

let cachedClient: GoogleGenAI | null | undefined;

export function getGeminiClient(): GoogleGenAI | null {
  if (cachedClient !== undefined) return cachedClient;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    cachedClient = null;
    return null;
  }
  cachedClient = new GoogleGenAI({ apiKey });
  return cachedClient;
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export async function generateStructuredJson<T>(params: {
  systemInstruction: string;
  userPrompt: string;
  fallback: () => T;
}): Promise<{ data: T; usedAi: boolean }> {
  const client = getGeminiClient();
  if (!client) {
    return { data: params.fallback(), usedAi: false };
  }

  try {
    const response = await client.models.generateContent({
      model: getGeminiModel(),
      contents: params.userPrompt,
      config: {
        systemInstruction: params.systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });
    const raw = response.text?.trim();
    if (!raw) {
      return { data: params.fallback(), usedAi: false };
    }
    const parsed = JSON.parse(raw) as T;
    return { data: parsed, usedAi: true };
  } catch (error) {
    console.warn("[Gemini JSON fallback triggered]:", error instanceof Error ? error.message : error);
    return { data: params.fallback(), usedAi: false };
  }
}

export async function generateTextWithFallback(params: {
  systemInstruction: string;
  userPrompt: string;
  fallback: () => string;
}): Promise<{ text: string; usedAi: boolean }> {
  const client = getGeminiClient();
  if (!client) {
    return { text: params.fallback(), usedAi: false };
  }

  try {
    const response = await client.models.generateContent({
      model: getGeminiModel(),
      contents: params.userPrompt,
      config: {
        systemInstruction: params.systemInstruction,
        temperature: 0.5,
      },
    });
    const text = response.text?.trim();
    if (!text) {
      return { text: params.fallback(), usedAi: false };
    }
    return { text, usedAi: true };
  } catch (error) {
    console.warn("[Gemini Text fallback triggered]:", error instanceof Error ? error.message : error);
    return { text: params.fallback(), usedAi: false };
  }
}
