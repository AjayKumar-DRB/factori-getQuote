"use client";

import * as React from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  Globe,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Badge, Button, Card, CardContent, QuoteChatOverlay } from "@factori/quote-widget";
import { getApiBaseUrl } from "@/lib/env";

const API_BASE = getApiBaseUrl();

export function FactoriExperience() {
  const [overlayOpen, setOverlayOpen] = React.useState(false);
  const [selectedCategory, setSelectedCategory] = React.useState<string | undefined>(undefined);

  const openQuote = (category?: string) => {
    setSelectedCategory(category);
    setOverlayOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#12263A]">
      {/* Top Utility Bar */}
      <div className="bg-[#002B5C] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between px-4 py-2 text-xs">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <Phone className="h-3.5 w-3.5 text-[#FF7637]" />
              Call Us: +91 874 707 4444
            </span>
            <span className="hidden text-[#C6D5E3] sm:inline">
              Mon–Sat 9 AM–7 PM IST • Bengaluru, India
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] text-[#C6D5E3] sm:inline">
              327+ Audited Factories • 136 Countries
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Brand Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#E3E8EF] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B2E4F] font-display text-xl font-extrabold text-white">
              f
            </div>
            <div>
              <div className="font-display text-xl font-extrabold leading-none text-[#0B2E4F]">
                factori<span className="text-[#FF5E14]">.com</span>
              </div>
              <div className="text-[11px] font-medium text-[#5A6B7E]">
                The Factory to the World
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#12263A] md:flex">
            <a href="#workflow" className="hover:text-[#FF5E14]">
              How It Works
            </a>
            <a href="#categories" className="hover:text-[#FF5E14]">
              Quick Start
            </a>
            <a href="#guarantees" className="hover:text-[#FF5E14]">
              Buyer Guarantees
            </a>
          </nav>

          <Button onClick={() => openQuote()} size="lg">
            <MessageSquare className="h-4 w-4" />
            Get Quote
          </Button>
        </div>
      </header>

      {/* Navy Hero Section */}
      <section className="bg-gradient-to-br from-[#071E36] via-[#0B2E4F] to-[#123B63] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="gold" className="px-3 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Redesigned Conversational Quote Agent • EN / தமிழ் / हिन्दी
            </Badge>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
              Streamline Your Procurement with{" "}
              <span className="text-[#FF5E14]">One AI Quote Chat.</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[#C6D5E3] sm:text-lg">
              Skip static multi-field forms. Click <strong>Get Quote</strong> to open our
              conversational procurement agent — it gathers your specs in seconds, checks live
              PostgreSQL factory rates (with automated web crawling fallback), and delivers an
              executive CMO proposal.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={() => openQuote()} className="h-12 px-7 text-base">
                Get Quote Overlay
                <ArrowRight className="h-4 w-4" />
              </Button>
              <a
                href="/get-quote"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#C9A227] px-6 text-base font-bold text-[#12263A] shadow-sm transition hover:bg-[#B8921F]"
              >
                Open Full Quotation Workspace
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
              <div>
                <div className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  327+
                </div>
                <div className="text-xs text-[#C6D5E3]">Audited Partner Factories</div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  136
                </div>
                <div className="text-xs text-[#C6D5E3]">Countries Served</div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold text-[#FF5E14] sm:text-3xl">
                  54.4L+
                </div>
                <div className="text-xs text-[#C6D5E3]">Products Delivered</div>
              </div>
            </div>
          </div>

          {/* Right Preview Card */}
          <div className="lg:col-span-5">
            <Card className="border-white/15 bg-white/10 p-5 text-white backdrop-blur-md">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-[#E3C860]">
                  <Bot className="h-4 w-4" />
                  3-Phase Agent Architecture
                </div>
                <Badge variant="orange">Chat Overlay</Badge>
              </div>

              <div className="space-y-3 text-sm">
                <div className="rounded-xl bg-white/10 p-3.5">
                  <div className="font-bold text-white">1. Information Gathering Overlay</div>
                  <p className="mt-1 text-xs text-[#C6D5E3]">
                    Collects all 12 legacy fields naturally in English, Tamil, or Hindi with inline
                    category & state/city pickers. Voice-ready transport included.
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-3.5">
                  <div className="font-bold text-white">
                    2. Quote Engine (Postgres + Web Crawler)
                  </div>
                  <p className="mt-1 text-xs text-[#C6D5E3]">
                    Queries internal PostgreSQL SKUs & tiered MOQ pricing; automatically triggers
                    web crawling fallback for unseeded catalog items.
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-3.5">
                  <div className="font-bold text-white">3. CMO Quote Presentation</div>
                  <p className="mt-1 text-xs text-[#C6D5E3]">
                    Presents itemized investment, bulk tier savings nudges, and 7-day sample / order
                    conversion CTAs in Factori’s CMO voice.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Quick Start Scenarios */}
      <section id="categories" className="bg-[#F5F7FA] py-14">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0B2E4F] sm:text-3xl">
                Launch a Quote by Category
              </h2>
              <p className="mt-1 text-sm text-[#5A6B7E]">
                Test both internal PostgreSQL pricing hits and live web-crawled fallback items.
              </p>
            </div>
            <Button variant="navy" onClick={() => openQuote()}>
              Open Blank Quote Overlay
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="border-[#E3E8EF]">
              <CardContent className="space-y-3 p-5">
                <Badge variant="success">
                  <Database className="h-3 w-3" /> Internal DB Hit
                </Badge>
                <h3 className="font-display text-lg font-bold text-[#0B2E4F]">
                  320 GSM Corporate Hoodies
                </h3>
                <p className="text-xs text-[#5A6B7E]">
                  Matches seeded PostgreSQL SKU tiers (10–1000+ pcs), embroidery rates, and Bengaluru
                  hub freight.
                </p>
                <Button className="w-full" onClick={() => openQuote("Hoodies")}>
                  Get Quote for Hoodies
                </Button>
              </CardContent>
            </Card>

            <Card className="border-[#E3E8EF]">
              <CardContent className="space-y-3 p-5">
                <Badge variant="success">
                  <TrendingUp className="h-3 w-3" /> Tier Savings Demo
                </Badge>
                <h3 className="font-display text-lg font-bold text-[#0B2E4F]">
                  4-in-1 Corporate Gifting Kits
                </h3>
                <p className="text-xs text-[#5A6B7E]">
                  Includes laser co-branding, GST input credit calculation, and one-click tier
                  upgrade nudges.
                </p>
                <Button className="w-full" onClick={() => openQuote("Corporate Gifting")}>
                  Get Quote for Corporate Kits
                </Button>
              </CardContent>
            </Card>

            <Card className="border-[#E3E8EF]">
              <CardContent className="space-y-3 p-5">
                <Badge variant="gold">
                  <Globe className="h-3 w-3" /> Web Crawler Fallback
                </Badge>
                <h3 className="font-display text-lg font-bold text-[#0B2E4F]">
                  Festive Diyas / Niche Catalog
                </h3>
                <p className="text-xs text-[#5A6B7E]">
                  Intentionally unseeded in Postgres — triggers live web crawling + PostgreSQL
                  CrawlCache extraction.
                </p>
                <Button
                  variant="navy"
                  className="w-full"
                  onClick={() => openQuote("Diyas & Traditional Oil Lamps")}
                >
                  Test Web Crawl Fallback
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section id="guarantees" className="border-t border-[#E3E8EF] bg-white py-10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 sm:grid-cols-4">
          {[
            "100% GST Input Credit Invoice",
            "24h Ready-Stock Dispatch",
            "Shortfall Refunded Guarantee",
            "Dedicated Account Manager",
          ].map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 rounded-xl border border-[#E3E8EF] bg-[#F5F7FA] p-3.5 text-xs font-semibold text-[#0B2E4F]"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#1F9D61]" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Sticky Bottom Quote Bar */}
      <footer className="mt-auto border-t border-[#1D4A78] bg-[#0B2E4F] py-3 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <CheckCircle2 className="h-4 w-4 text-[#C9A227]" />
            <span>
              <strong>For Bulk Orders / Customisations?</strong> Get an instant CMO-backed quote in
              under 60 seconds.
            </span>
          </div>
          <Button size="sm" onClick={() => openQuote()}>
            Get Quote
          </Button>
        </div>
      </footer>

      {/* Chat Overlay Modal */}
      <QuoteChatOverlay
        open={overlayOpen}
        onOpenChange={setOverlayOpen}
        apiBaseUrl={API_BASE}
        initialCategory={selectedCategory}
      />
    </div>
  );
}
