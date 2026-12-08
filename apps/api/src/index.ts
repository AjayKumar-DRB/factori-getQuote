import "dotenv/config";
import express from "express";
import cors from "cors";
import { prisma } from "./db/client.js";
import { chatRouter } from "./routes/chat.js";
import { quotesRouter } from "./routes/quotes.js";

const app = express();
app.set("trust proxy", 1);

const port = Number(process.env.PORT || 4000);
const corsOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);

if (process.env.NODE_ENV === "production") {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error("[Factori API] DATABASE_URL is missing in production environment.");
  }
  if (!process.env.CORS_ORIGIN?.trim()) {
    console.warn("[Factori API] CORS_ORIGIN is not set; defaulting to http://localhost:3000.");
  }
}

app.use(
  cors({
    origin: corsOrigins.length ? corsOrigins : true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (_req, res) => {
  let dbConnected = false;
  let catalogCount = 0;
  try {
    catalogCount = await prisma.catalogItem.count();
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  return res.json({
    ok: true,
    service: "@factori/api",
    dbConnected,
    catalogCount,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    firecrawlConfigured: Boolean(process.env.FIRECRAWL_API_KEY?.trim()),
  });
});

app.use("/api/chat", chatRouter);
app.use("/api/quotes", quotesRouter);

app.listen(port, () => {
  console.log(`Factori Quote API listening on http://localhost:${port}`);
});
