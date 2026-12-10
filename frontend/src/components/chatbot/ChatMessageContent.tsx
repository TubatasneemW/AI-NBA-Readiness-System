"use client";

import React from "react";

interface ChatMessageContentProps {
  content: string;
  isUser?: boolean;
}

// Helper to parse inline markdown (bold **text**, inline `code`, and parenthetical badges)
const renderInlineContent = (text: string, isUser = false): React.ReactNode[] => {
  // Regex to match **bold** and `code`
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  const elements: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      elements.push(
        renderBadgesAndText(text.substring(lastIndex, match.index), isUser, elements.length)
      );
    }

    const token = match[0];
    const key = `token-${elements.length}-${match.index}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      const boldText = token.slice(2, -2);
      elements.push(
        <strong
          key={key}
          className={
            isUser
              ? "font-bold text-white"
              : "font-bold text-[#185C4A]"
          }
        >
          {boldText}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      const codeText = token.slice(1, -1);
      elements.push(
        <code
          key={key}
          className={
            isUser
              ? "rounded bg-white/20 px-1 py-0.5 font-mono text-[10px] text-white"
              : "rounded bg-[#EAF3EF] px-1 py-0.5 font-mono text-[10px] text-[#185C4A] border border-[#C2DFD7]"
          }
        >
          {codeText}
        </code>
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    elements.push(
      renderBadgesAndText(text.substring(lastIndex), isUser, elements.length)
    );
  }

  return elements;
};

// Helper to highlight key NBA status badges like (Critical Gap), (0.0%), (84.7%), etc.
const renderBadgesAndText = (plainText: string, isUser: boolean, baseKey: number): React.ReactNode => {
  if (isUser) return plainText;

  // Highlight status tags
  const badgeRegex = /(\((?:Critical Gap|Major Gap|Critical Improvement|Notice:|RESOLVED|COMPLETED|IN_PROGRESS|HIGH|MEDIUM|LOW|\d+\.?\d*\%)\))/g;
  const parts = plainText.split(badgeRegex);

  if (parts.length === 1) return plainText;

  return (
    <span key={`sub-${baseKey}`}>
      {parts.map((part, pIdx) => {
        if (!part) return null;
        if (badgeRegex.test(part)) {
          const lower = part.toLowerCase();
          const isDanger = lower.includes("critical") || lower.includes("0.0%") || lower.includes("high");
          const isSuccess = lower.includes("resolved") || lower.includes("completed") || (lower.includes("%") && !lower.includes("0.0%"));
          const isWarning = lower.includes("major") || lower.includes("medium");

          const badgeClasses = isDanger
            ? "bg-rose-100 text-rose-800 border-rose-200"
            : isSuccess
            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
            : isWarning
            ? "bg-amber-100 text-amber-800 border-amber-200"
            : "bg-teal-50 text-teal-800 border-teal-200";

          return (
            <span
              key={`badge-${pIdx}`}
              className={`inline-block mx-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold border ${badgeClasses}`}
            >
              {part.replace(/[()]/g, "")}
            </span>
          );
        }
        return part;
      })}
    </span>
  );
};

export const ChatMessageContent: React.FC<ChatMessageContentProps> = ({ content, isUser = false }) => {
  if (isUser) {
    return <div className="whitespace-pre-line text-xs">{content}</div>;
  }

  // Pre-clean content: replace weird leading asterisks like "* **" or "***"
  const rawLines = content.split("\n");
  const parsedBlocks: React.ReactNode[] = [];
  let currentListItems: React.ReactNode[] = [];
  let isCurrentListOrdered = false;

  const flushList = () => {
    if (currentListItems.length > 0) {
      const listKey = `list-${parsedBlocks.length}`;
      if (isCurrentListOrdered) {
        parsedBlocks.push(
          <ol key={listKey} className="my-1.5 space-y-1 pl-1 text-xs">
            {currentListItems}
          </ol>
        );
      } else {
        parsedBlocks.push(
          <ul key={listKey} className="my-1.5 space-y-1 pl-1 text-xs">
            {currentListItems}
          </ul>
        );
      }
      currentListItems = [];
      isCurrentListOrdered = false;
    }
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trimEnd();

    // Empty line separates blocks
    if (!line.trim()) {
      flushList();
      continue;
    }

    // Check for blockquote / notice: > ...
    if (line.trim().startsWith(">")) {
      flushList();
      const quoteText = line.replace(/^>\s*/, "");
      parsedBlocks.push(
        <div
          key={`quote-${i}`}
          className="my-1.5 rounded-lg border-l-3 border-[#438F83] bg-[#EAF3EF]/60 p-2 text-[11px] text-[#26332F] italic"
        >
          {renderInlineContent(quoteText, isUser)}
        </div>
      );
      continue;
    }

    // Check for Headings: ### or ## or #
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushList();
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];

      if (level <= 2) {
        parsedBlocks.push(
          <h3
            key={`h-${i}`}
            className="mt-3 mb-1 font-bold text-[#185C4A] text-[13px] border-b border-[#E3E7DE] pb-1 flex items-center gap-1.5"
          >
            {renderInlineContent(headingText, isUser)}
          </h3>
        );
      } else {
        parsedBlocks.push(
          <h4
            key={`h-${i}`}
            className="mt-2.5 mb-1 font-bold text-[#185C4A] text-xs flex items-center gap-1"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#438F83] inline-block" />
            {renderInlineContent(headingText, isUser)}
          </h4>
        );
      }
      continue;
    }

    // Check for Bullet Lists: *, -, +, •, or * **...
    const bulletMatch = line.match(/^(\s*)([*•+-]|\d+\.)\s+(.+)$/);
    if (bulletMatch) {
      const marker = bulletMatch[2];
      const itemText = bulletMatch[3];
      const isOrdered = /^\d+\./.test(marker);

      if (currentListItems.length > 0 && isCurrentListOrdered !== isOrdered) {
        flushList();
      }
      isCurrentListOrdered = isOrdered;

      currentListItems.push(
        <li key={`item-${i}`} className="flex items-start gap-2 leading-relaxed">
          {isOrdered ? (
            <span className="font-bold text-[#185C4A] text-[11px] min-w-[14px] shrink-0 mt-0.5">
              {marker}
            </span>
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-[#438F83] mt-1.5 shrink-0" />
          )}
          <span className="flex-1 text-[#26332F]">
            {renderInlineContent(itemText, isUser)}
          </span>
        </li>
      );
      continue;
    }

    // Regular paragraph line
    flushList();
    parsedBlocks.push(
      <p key={`p-${i}`} className="my-1 text-xs text-[#26332F] leading-relaxed">
        {renderInlineContent(line, isUser)}
      </p>
    );
  }

  flushList();

  return <div className="space-y-1">{parsedBlocks}</div>;
};
