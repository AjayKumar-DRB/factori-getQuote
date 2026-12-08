"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Phone, ShieldCheck } from "lucide-react";
import { QuoteAssistantWorkspace } from "@factori/quote-widget";
import { getApiBaseUrl } from "@/lib/env";

const API_BASE = getApiBaseUrl();

export function QuoteAssistantPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#12263A]">
      {/* Top Utility Bar */}
      <div className="bg-[#002B5C] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between px-4 py-2 text-xs">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <Phone className="h-3.5 w-3.5 text-[#FF7637]" />
              Call Us: +91 874 707 4444
            </span>
            <span className="hidden text-[#C6D5E3] sm:inline">
              Sushine Exports Pvt. Ltd. • Bengaluru, India
            </span>
          </div>
          <span className="hidden items-center gap-1.5 text-[#C6D5E3] sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1F9D61]" />
            Direct Factory & Custom Procurement
          </span>
        </div>
      </div>

      {/* Navbar */}
      <header className="border-b border-[#E3E8EF] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B2E4F] font-display text-lg font-extrabold text-white">
              f
            </div>
            <div>
              <div className="font-display text-lg font-extrabold leading-none text-[#0B2E4F]">
                factori<span className="text-[#FF5E14]">.com</span>
              </div>
              <div className="text-[11px] font-medium text-[#5A6B7E]">
                The Factory to the World
              </div>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-lg border border-[#CED4DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2E4F] hover:bg-[#F5F7FA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>
      </header>

      {/* Single-View AI Quotation Assistant */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-4 sm:px-4 sm:py-6">
        <QuoteAssistantWorkspace apiBaseUrl={API_BASE} />
      </main>
    </div>
  );
}
