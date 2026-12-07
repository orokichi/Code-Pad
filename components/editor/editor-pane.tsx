"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { EditorView } from "@codemirror/view";
import { useStore, type PaneKind } from "@/lib/store";
import { CodeEditor, formatDoc, type CmThemeOptions } from "./code-editor";
import { IconPlus, IconX, IconWand, IconSparkles, IconGhost, IconLayers } from "@/components/icons";

export type Selection = { pane: PaneKind; text: string; from: number; to: number } | null;

const PANES: { id: PaneKind; label: string; short: string; tint: string }[] = [
  { id: "html", label: "index.html", short: "HTML", tint: "#f97316" },
  { id: "css", label: "style.css", short: "CSS", tint: "#3b82f6" },
  { id: "js", label: "script.js", short: "JS", tint: "#eab308" },
];

export function EditorPane({
  onSelectionChange,
  onAskSelection,
  onOpenTrace,
  className = "",
}: {
  onSelectionChange: (s: Selection) => void;
  onAskSelection: (s: NonNullable<Selection>) => void;
  onOpenTrace: () => void;
  className?: string;
}) {
  const files = useStore((s) => s.files);
  const setFile = useStore((s) => s.setFile);
  const settings = useStore((s) => s.settings);
  const activePane = useStore((s) => s.activePane);
  const setActivePane = useStore((s) => s.setActivePane);
  const ghost = useStore((s) => s.trace);
  const dark = useIsDark();

  const [cursor, setCursor] = useState({ line: 1, col: 1, sel: 0 });
  const [ghostOn, setGhostOn] = useState(true);
  const [localSel, setLocalSel] = useState<Selection>(null);
  const views = useRef<Record<string, EditorView | null>>({});

  const theme: CmThemeOptions = {
    dark,
    fontSize: settings.fontSize,
    lineHeight: settings.lineHeight,
    tabSize: settings.tabSize,
    wordWrap: settings.wordWrap,
    lineNumbers: settings.lineNumbers,
    activeLine: settings.activeLine,
    autocomplete: settings.autocomplete,
    autoCloseBrackets: settings.autoCloseBrackets,
    highlightMatches: settings.highlightMatches,
    cursorStyle: settings.cursorStyle,
    cursorBlink: settings.cursorBlink,
  };

  const handleKey = useCallback(
    (e: KeyboardEvent, pane: PaneKind) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const view = views.current[pane];
        if (!view) return true;
        const sel = view.state.selection.main;
        const text = view.state.sliceDoc(sel.from, sel.to);
        if (text.trim()) {
          onAskSelection({ pane, text, from: sel.from, to: sel.to });
        } else {
          const line = view.state.doc.lineAt(sel.head);
          onAskSelection({ pane, text: line.text, from: line.from, to: line.to });
        }
        return true;
      }
      if (e.key === "Tab" && settings.tabIndent && !e.shiftKey) {
        // let CodeMirror's indentWithTab handle it
        return false;
      }
      return false;
    },
    [onAskSelection, settings.tabIndent]
  );

  const useGhost = ghost.active && ghost.reference && ghostOn;
  const ghostCode = ghost.reference ? ghost.reference[activePane] : "";

  return (
    <div className={`flex h-full min-h-0 flex-col bg-[var(--panel-bg)] ${className}`}>
      {/* tab bar */}
      <div className="flex h-10 shrink-0 items-center gap-0.5 border-b px-2">
        {PANES.map((p) => {
          const active = activePane === p.id;
          const lines = files[p.id].split("\n").length;
          return (
            <button
              key={p.id}
              onClick={() => setActivePane(p.id)}
              className={`group relative flex h-[30px] items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition-colors ${
                active
                  ? "bg-[var(--accent)]/10 text-[var(--fg)]"
                  : "text-[var(--fg-muted)] hover:bg-[var(--fg)]/5 hover:text-[var(--fg)]"
              }`}
              aria-selected={active}
              role="tab"
            >
              <span
                className="h-[7px] w-[7px] rounded-[2px]"
                style={{ background: p.tint, opacity: active ? 1 : 0.55 }}
              />
              {p.label}
              <span className="ml-0.5 text-[9.5px] tabular-nums text-[var(--fg-dim)]">{lines}</span>
              {active && (
                <span className="absolute inset-x-2 -bottom-[9px] h-[2px] rounded-full bg-[var(--accent)]" />
              )}
            </button>
          );
        })}

        <div className="ml-auto flex items-center gap-1">
          {ghost.active && ghost.reference && (
            <button
              onClick={() => setGhostOn((v) => !v)}
              className={`tip flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors ${
                ghostOn
                  ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "text-[var(--fg-muted)]"
              }`}
              data-tip={ghostOn ? "Hide reference ghost" : "Show reference ghost"}
              aria-pressed={ghostOn}
            >
              <IconGhost size={13} /> Ghost
            </button>
          )}
          <button
            className="icon-btn tip h-7 w-7"
            data-tip="Format document"
            onClick={() => formatDoc(views.current[activePane] ?? null)}
            aria-label="Format document"
          >
            <IconWand size={14} />
          </button>
          <button
            className="icon-btn tip h-7 w-7"
            data-tip="Trace Mode — learn with a reference"
            onClick={onOpenTrace}
            aria-label="Open Trace Mode"
          >
            <IconLayers size={14} />
          </button>
        </div>
      </div>

      {/* editors (kept mounted so undo/history survives tab switches) */}
      <div className="relative min-h-0 flex-1">
        {ghost.active && (
          <div className="flex items-center gap-2 border-b bg-[var(--accent)]/6 px-3 py-1.5 text-[11px] text-[var(--fg-muted)]">
            <IconGhost size={12} className="text-[var(--accent)]" />
            <span>
              <strong className="font-semibold text-[var(--accent)]">Trace Mode</strong> · reference
              solution shown in ghost text behind your code
            </span>
            <button
              className="ml-auto text-[11px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
              onClick={() => useStore.getState().exitTrace()}
            >
              Exit
            </button>
          </div>
        )}

        <div className="relative h-full">
          {PANES.map((p) => (
            <div
              key={p.id}
              className="absolute inset-0"
              style={{ display: activePane === p.id ? "block" : "none" }}
            >
              {useGhost && ghostCode && (
                <div
                  className="ghost-layer pointer-events-none absolute inset-0 z-0 overflow-hidden"
                  style={{ opacity: settings.ghostOpacity }}
                  aria-hidden="true"
                >
                  <CodeEditor
                    value={ghostCode}
                    onChange={() => {}}
                    language={p.id}
                    theme={{ ...theme, activeLine: false, autocomplete: false }}
                    editable={false}
                    ariaLabel="Reference ghost code"
                  />
                </div>
              )}
              <div className="relative z-10 h-full">
                <CodeEditor
                  value={files[p.id]}
                  onChange={(v) => setFile(p.id, v)}
                  language={p.id}
                  theme={theme}
                  placeholder={`Write your ${p.short} here…`}
                  onCursor={(line, col, sel) => {
                    if (activePane === p.id) setCursor({ line, col, sel });
                  }}
                  onSelectionChange={(s) => {
                    if (activePane !== p.id) return;
                    const next = s ? { pane: p.id, ...s } : null;
                    onSelectionChange(next);
                    setLocalSel(next && next.text.trim().length > 1 ? next : null);
                  }}
                  onKeydown={(e) => handleKey(e, p.id)}
                  onMount={(v) => {
                    views.current[p.id] = v;
                  }}
                  ariaLabel={`${p.label} editor`}
                />
              </div>
            </div>
          ))}
        </div>

        {localSel && (
          <button
            onClick={() => {
              onAskSelection(localSel);
              setLocalSel(null);
            }}
            className="absolute bottom-3 right-4 z-30 flex animate-float-in items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--panel-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent)] shadow-lg transition-transform hover:-translate-y-px"
          >
            <IconSparkles size={12} />
            Ask Codepilot about this
            <kbd className="ml-1 rounded border px-1 font-mono text-[9px] text-[var(--fg-muted)]">⌘K</kbd>
          </button>
        )}
      </div>

      {/* status bar */}
      <div className="flex h-7 shrink-0 items-center gap-3 border-t px-3 text-[10.5px] tabular-nums text-[var(--fg-muted)]">
        <span>{PANES.find((p) => p.id === activePane)?.label}</span>
        <span className="text-[var(--fg-dim)]">L{String(cursor.line).padStart(2, "0")} : C{String(cursor.col).padStart(2, "0")}</span>
        {cursor.sel > 0 && <span>{cursor.sel} lines selected</span>}
        <span className="ml-auto hidden sm:inline">
          {settings.cursorStyle === "line" ? "line" : settings.cursorStyle} cursor · {settings.fontSize}px ·{" "}
          {settings.tabSize} spaces
        </span>
        <span className="hidden text-[var(--fg-dim)] md:inline">⌘K ask Codepilot</span>
      </div>
    </div>
  );
}

export function useIsDark() {
  const theme = useStore((s) => s.settings.theme);
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const cb = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  }, []);
  return theme === "dark" || (theme === "auto" && systemDark);
}
