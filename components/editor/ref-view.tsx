"use client";

import { useMemo } from "react";
import { compareLines } from "@/lib/ai";

/**
 * A lightweight, dependency-free code viewer used for the Trace Mode reference.
 * It cannot be edited; it just needs to be perfectly readable, line-aligned and
 * scroll-synced with the user's real editor so the two panes read as one spread.
 */
export function RefView({
  code,
  userCode,
  language,
  fontSize,
  lineHeight,
  showDiff,
  className,
}: {
  code: string;
  userCode: string;
  language: "html" | "css" | "js";
  fontSize: number;
  lineHeight: number;
  showDiff: boolean;
  className?: string;
}) {
  const diff = useMemo(
    () => (showDiff ? compareLines(userCode, code) : null),
    [userCode, code, showDiff]
  );
  const lines = code.split("\n");

  return (
    <div className={`thin-scroll h-full overflow-auto ${className ?? ""}`} tabIndex={0}>
      <pre
        className="min-h-full py-2 font-mono"
        style={{ fontSize, lineHeight }}
        aria-label={`Reference solution for ${language}`}
      >
        {lines.map((line, i) => {
          const status = diff?.status[i];
          return (
            <div
              key={i}
              className={`group relative flex border-l-2 ${
                status === "bad"
                  ? "border-amber-400/70 bg-amber-500/10"
                  : "border-transparent"
              }`}
            >
              <span
                className="w-9 shrink-0 select-none pr-2 text-right text-[0.78em] tabular-nums text-[var(--fg-dim)]"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <code className="min-w-0 flex-1 whitespace-pre-wrap break-words pr-3 text-[var(--fg)]">
                {line || " "}
                {status === "bad" && showDiff && (
                  <span className="ml-1.5 rounded-sm bg-amber-500/20 px-1 py-px align-middle text-[0.66em] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                    todo
                  </span>
                )}
              </code>
            </div>
          );
        })}
      </pre>
    </div>
  );
}
