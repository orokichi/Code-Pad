"use client";

import { useEffect } from "react";
import { IconX, IconKeyboard } from "@/components/icons";

const GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: "Editing",
    items: [
      { keys: ["⌘", "S"], label: "Save pad locally" },
      { keys: ["⌘", "K"], label: "Ask Codepilot about the selection" },
      { keys: ["⌘", "↵"], label: "Send message in Codepilot" },
      { keys: ["Tab"], label: "Indent selection" },
      { keys: ["⌘", "["], label: "Outdent selection" },
      { keys: ["⌘", "F"], label: "Search in the active pane" },
    ],
  },
  {
    title: "Workspace",
    items: [
      { keys: ["⌘", "B"], label: "Toggle Codepilot sidebar" },
      { keys: ["⌘", ","], label: "Open settings" },
      { keys: ["Esc"], label: "Close panel / exit Trace Mode" },
      { keys: ["⌘", "Z"], label: "Undo" },
      { keys: ["⌘", "⇧", "Z"], label: "Redo" },
    ],
  },
];

export function ShortcutsModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
      <button className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} aria-label="Close" />
      <div className="relative w-full max-w-[520px] animate-float-in rounded-2xl border bg-[var(--panel-bg)] p-5 shadow-2xl">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-[var(--accent)]">
            <IconKeyboard size={16} />
          </div>
          <div>
            <h2 className="text-[14px] font-semibold">Keyboard shortcuts</h2>
            <p className="text-[11px] text-[var(--fg-muted)]">On Windows / Linux, ⌘ means Ctrl.</p>
          </div>
          <button className="icon-btn ml-auto" onClick={onClose} aria-label="Close">
            <IconX size={15} />
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-dim)]">{g.title}</p>
              <ul className="space-y-1.5">
                {g.items.map((it) => (
                  <li key={it.label} className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] text-[var(--fg-muted)]">{it.label}</span>
                    <span className="flex shrink-0 gap-1">
                      {it.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded border bg-[var(--panel-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg)] shadow-[0_1px_0_var(--border-strong)]"
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
