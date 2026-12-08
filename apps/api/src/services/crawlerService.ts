import * as cheerio from "cheerio";
import type { ExternalReference } from "@factori/shared";
import { prisma } from "../db/client.js";
import { generateStructuredJson } from "../lib/llm.js";

export interface ExternalDiscoveryResult {
  found: boolean;
  listings: ExternalReference[];
  searchUrl: string;
  sourceNotes: string;
}

export function cleanSearchQuery(raw: string, fallbackCategory: string): string {
  const cleaned = raw
    .replace(
      /\b(?:i\s+need|need|want|looking\s+for|please|quote\s+for|order|pcs|pieces|units|nos|qty|quantity|within|in|for|to|from|my|the|a|an|employee|gifts?|company)\b/gi,
      " ",
    )
    .replace(/\b\d+\s*(?:days?|weeks?|months?)?\b/gi, " ")
    .replace(/[^a-zA-Z0-9\s&-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length >= 3 ? cleaned : fallbackCategory;
}

export function buildFactoriSearchUrl(baseUrl: string, query: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const params = new URLSearchParams({
    category_id: "",
    q: query.trim(),
  });
  return `${cleanBase}/search?${params.toString()}`;
}

function stripFactoriChrome(text: string): string {
  const markers = ["Clear all", "Price: High to Low", "Search:"];
  for (const marker of markers) {
    const idx = text.indexOf(marker);
    if (idx !== -1 && text.length - idx > 200) {
      return text.slice(idx).slice(0, 7000);
    }
  }
  return text.slice(0, 7000);
}

async function scrapePageMarkdownOrText(
  url: string,
): Promise<{ text: string; ok: boolean }> {
  const firecrawlKey = process.env.FIRECRAWL_API_KEY?.trim();
  if (firecrawlKey) {
    try {
      const fcRes = await fetch("https://api.firecrawl.dev/v1/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${firecrawlKey}`,
        },
        body: JSON.stringify({
          url,
          formats: ["markdown"],
          waitFor: 2500,
          onlyMainContent: true,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (fcRes.ok) {
        const json = (await fcRes.json()) as { data?: { markdown?: string } };
        if (json.data?.markdown) {
          return { text: stripFactoriChrome(json.data.markdown), ok: true };
        }
      }
    } catch {
      // Fallback to direct fetch + cheerio
    }
  }

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "FactoriQuoteBot/1.0 (+https://factori.com)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { text: "", ok: false };
    const html = await res.text();
    const $ = cheerio.load(html);
    $("script, style, noscript, svg, header, nav, footer").remove();
    const rawBody = $("body").text().replace(/\s+/g, " ").trim();
    const text = stripFactoriChrome(rawBody);
    return { text, ok: text.length > 60 };
  } catch {
    return { text: "", ok: false };
  }
}

function extractListingsWithRegex(
  snippet: string,
  defaultUrl: string,
  retrievedAt: string,
): ExternalReference[] {
  const listings: ExternalReference[] = [];
  // Match markdown links + nearby prices from Factori search output or product listings
  const cardRegex = /\[([^\]]{6,100})\]\((https?:\/\/[^\s)]+)\)/g;
  let match: RegExpExecArray | null;
  while ((match = cardRegex.exec(snippet)) !== null && listings.length < 5) {
    const title = match[1].trim();
    const url = match[2];
    if (/skip to|home|all products|clear all|get quote|checkout/i.test(title)) continue;
    const windowText = snippet.slice(match.index, match.index + 420);
    const priceMatch = windowText.match(/(?:₹|Rs\.?|INR)\s*([0-9,]{2,6}(?:\.\d+)?)/i);
    const price = priceMatch ? Number(priceMatch[1].replace(/,/g, "")) : null;
    if (price && price >= 20 && price <= 100000) {
      listings.push({
        title,
        priceInr: Math.round(price),
        currency: "INR",
        sourceName: new URL(url).hostname.replace(/^www\./, ""),
        url,
        retrievedAt,
      });
    }
  }

  if (listings.length === 0) {
    const rawPrices = [...snippet.matchAll(/(?:₹|Rs\.?|INR)\s*([0-9,]{2,6}(?:\.\d+)?)/gi)]
      .map((m) => Number(m[1].replace(/,/g, "")))
      .filter((n) => n >= 20 && n <= 100000)
      .slice(0, 3);
    for (const price of rawPrices) {
      listings.push({
        title: "External Product Reference",
        priceInr: Math.round(price),
        currency: "INR",
        sourceName: new URL(defaultUrl).hostname.replace(/^www\./, ""),
        url: defaultUrl,
        retrievedAt,
      });
    }
  }

  return listings;
}

/**
 * Source B: External Web Discovery.
 * IMPORTANT: Never inserts discovered products or prices into the primary CatalogItem DB.
 * Never fabricates fallback prices when no reliable price is found.
 */
export async function discoverExternalPrices(params: {
  category: string;
  productQuery: string;
  referenceUrl?: string;
}): Promise<ExternalDiscoveryResult> {
  const searchQuery = cleanSearchQuery(params.productQuery || params.category, params.category);
  const queryKey = `ext::${params.category}::${searchQuery}::${params.referenceUrl ?? ""}`
    .toLowerCase()
    .trim();

  // 1. Check short-lived CrawlCache (separate from primary CatalogItem table)
  try {
    const cached = await prisma.crawlCache.findUnique({ where: { queryKey } });
    if (cached && cached.expiresAt > new Date()) {
      return cached.extractedSpecs as unknown as ExternalDiscoveryResult;
    }
  } catch {
    // Non-fatal cache read failure
  }

  const baseUrl = process.env.FACTORI_BASE_URL || "https://factori.com";
  const searchUrl = params.referenceUrl || buildFactoriSearchUrl(baseUrl, searchQuery);

  if (process.env.ALLOW_LIVE_WEB_CRAWL === "false") {
    return {
      found: false,
      listings: [],
      searchUrl,
      sourceNotes: "External web lookup disabled; no reliable external pricing available.",
    };
  }

  const retrievedAt = new Date().toISOString().slice(0, 10);
  const scraped = await scrapePageMarkdownOrText(searchUrl);

  if (!scraped.ok || scraped.text.length < 40) {
    return {
      found: false,
      listings: [],
      searchUrl,
      sourceNotes: `No reliable external product prices returned from ${searchUrl}.`,
    };
  }

  const regexListings = extractListingsWithRegex(scraped.text, searchUrl, retrievedAt);

  interface LlmListingExtract {
    listings: Array<{
      title: string;
      priceInr: number | null;
      url?: string;
      sourceName?: string;
    }>;
  }

  // Ask Gemini ONLY to extract actual listings visible in the crawled text (never invent prices)
  const { data: llmData, usedAi } = await generateStructuredJson<LlmListingExtract>({
    systemInstruction: `Extract ONLY real product listings and INR prices explicitly present in the crawled webpage text below that reasonably match "${searchQuery}" (${params.category}).
Ignore cart badges like "₹0.00" or MRP strikethroughs if a selling price is shown.
If NO relevant product or numeric price appears in the text, return { "listings": [] }. Never invent prices.
Return JSON: { "listings": [{ "title": string, "priceInr": number | null, "url": string?, "sourceName": string? }] }`,
    userPrompt: `Target Query: ${searchQuery}
URL: ${searchUrl}
Crawled Text:
${scraped.text.slice(0, 5000)}`,
    fallback: () => ({ listings: regexListings }),
  });

  const rawList = usedAi && Array.isArray(llmData?.listings) ? llmData.listings : regexListings;
  const validListings: ExternalReference[] = rawList
    .filter((item) => item.title && typeof item.priceInr === "number" && item.priceInr >= 20)
    .slice(0, 5)
    .map((item) => {
      const targetUrl = item.url && item.url.startsWith("http") ? item.url : searchUrl;
      let host = "factori.com";
      try {
        host = new URL(targetUrl).hostname.replace(/^www\./, "");
      } catch {
        // default host
      }
      return {
        title: item.title.trim(),
        priceInr: Math.round(item.priceInr as number),
        currency: "INR",
        sourceName: item.sourceName || host,
        url: targetUrl,
        retrievedAt,
      };
    });

  const result: ExternalDiscoveryResult =
    validListings.length > 0
      ? {
          found: true,
          listings: validListings,
          searchUrl,
          sourceNotes: `Retrieved ${validListings.length} comparable external reference listing(s) on ${retrievedAt}. Indicative market pricing requires Factori verification.`,
        }
      : {
          found: false,
          listings: [],
          searchUrl,
          sourceNotes: `No reliable matching price found at ${searchUrl}.`,
        };

  // Cache in CrawlCache only (NEVER write into CatalogItem)
  try {
    const expiresAt = new Date(Date.now() + 6 * 60 * 60 * 1000);
    await prisma.crawlCache.upsert({
      where: { queryKey },
      update: {
        sourceUrl: searchUrl,
        rawSnippet: scraped.text.slice(0, 2000),
        extractedSpecs: result as unknown as object,
        fetchedAt: new Date(),
        expiresAt,
      },
      create: {
        queryKey,
        sourceUrl: searchUrl,
        rawSnippet: scraped.text.slice(0, 2000),
        extractedSpecs: result as unknown as object,
        expiresAt,
      },
    });
  } catch {
    // Non-fatal
  }

  return result;
}
