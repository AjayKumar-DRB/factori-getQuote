import * as React from "react";

interface FormattedChatTextProps {
  content: string;
  inverted?: boolean;
}

function renderInlineFormatting(text: string, inverted: boolean): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  // Match ***bold-italic***, **bold**, *italic*, _italic_, or `code`
  const tokenRegex = /(\*\*\*[^*\n]+?\*\*\*|\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|_[^_\n]+?_|\`[^`\n]+?\`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("***") && token.endsWith("***")) {
      parts.push(
        <strong
          key={`bi-${key++}`}
          className={inverted ? "font-bold italic text-white" : "font-bold italic text-[#0B2E4F]"}
        >
          {token.slice(3, -3)}
        </strong>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong
          key={`b-${key++}`}
          className={inverted ? "font-bold text-white" : "font-bold text-[#0B2E4F]"}
        >
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (
      (token.startsWith("*") && token.endsWith("*")) ||
      (token.startsWith("_") && token.endsWith("_"))
    ) {
      parts.push(
        <em
          key={`i-${key++}`}
          className={inverted ? "italic text-white/90" : "italic text-[#5A6B7E]"}
        >
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`c-${key++}`}
          className={
            inverted
              ? "rounded bg-white/15 px-1.5 py-0.5 font-mono text-xs text-white"
              : "rounded bg-[#F5F7FA] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#0B2E4F]"
          }
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function FormattedChatText({ content, inverted = false }: FormattedChatTextProps) {
  const blocks = content.split(/\n{2,}/);

  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split("\n")
          .map((l) => l.trimEnd())
          .filter((l) => l.trim().length > 0);

        if (lines.length === 0) return null;

        const isBulletLine = (l: string) => /^\s*(?:[-*•])\s+/.test(l);
        const isOrderedLine = (l: string) => /^\s*\d+\.\s+/.test(l);
        const isHeadingLine = (l: string) => /^\s*#{1,3}\s+/.test(l);

        const elements: React.ReactNode[] = [];
        let bulletBuffer: string[] = [];
        let orderedBuffer: string[] = [];

        const flushBullets = (keyPrefix: string) => {
          if (bulletBuffer.length === 0) return;
          elements.push(
            <ul key={`${keyPrefix}-ul`} className="space-y-1.5 pl-1">
              {bulletBuffer.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${
                      inverted ? "bg-[#FF7637]" : "bg-[#FF5E14]"
                    }`}
                  />
                  <span>{renderInlineFormatting(item, inverted)}</span>
                </li>
              ))}
            </ul>,
          );
          bulletBuffer = [];
        };

        const flushOrdered = (keyPrefix: string) => {
          if (orderedBuffer.length === 0) return;
          elements.push(
            <ol key={`${keyPrefix}-ol`} className="list-decimal space-y-1.5 pl-5">
              {orderedBuffer.map((item, idx) => (
                <li key={idx}>{renderInlineFormatting(item, inverted)}</li>
              ))}
            </ol>,
          );
          orderedBuffer = [];
        };

        lines.forEach((line, lIdx) => {
          if (isBulletLine(line)) {
            flushOrdered(`b${bIdx}-l${lIdx}`);
            bulletBuffer.push(line.replace(/^\s*(?:[-*•])\s+/, ""));
          } else if (isOrderedLine(line)) {
            flushBullets(`b${bIdx}-l${lIdx}`);
            orderedBuffer.push(line.replace(/^\s*\d+\.\s+/, ""));
          } else if (isHeadingLine(line)) {
            flushBullets(`b${bIdx}-l${lIdx}`);
            flushOrdered(`b${bIdx}-l${lIdx}`);
            const headingText = line.replace(/^\s*#{1,3}\s+/, "");
            elements.push(
              <h4
                key={`h-${bIdx}-${lIdx}`}
                className={
                  inverted
                    ? "text-sm font-bold text-white"
                    : "text-sm font-bold text-[#0B2E4F]"
                }
              >
                {renderInlineFormatting(headingText, inverted)}
              </h4>,
            );
          } else {
            flushBullets(`b${bIdx}-l${lIdx}`);
            flushOrdered(`b${bIdx}-l${lIdx}`);
            elements.push(
              <p key={`p-${bIdx}-${lIdx}`}>
                {renderInlineFormatting(line, inverted)}
              </p>,
            );
          }
        });
        flushBullets(`b${bIdx}-end`);
        flushOrdered(`b${bIdx}-oend`);

        return <React.Fragment key={bIdx}>{elements}</React.Fragment>;
      })}
    </div>
  );
}
