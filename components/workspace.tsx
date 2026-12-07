"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStore, type PaneKind } from "@/lib/store";
import { Header } from "./header";
import { EditorPane, useIsDark } from "./editor/editor-pane";
import { PreviewFrame } from "./preview/preview-frame";
import { Codepilot } from "./codepilot/codepilot";
import { TracePanel } from "./trace/trace-panel";
import { SettingsPanel, type SettingsTab } from "./settings/settings-panel";
import { ShortcutsModal } from "./shortcuts-modal";
import { IconGhost, IconChevron, IconSparkles } from "./icons";
import { decodeShare } from "@/lib/share";

export type Selection = { pane: PaneKind; text: string; from: number; to: number } | null;

export function Workspace({ initialPad }: { initialPad?: { files: { html: string; css: string; js: string }; name: string } | null }) {
  const settings = useStore((s) => s.settings);
  const trace = useStore((s) => s.trace);
  const hydrated = useStore((s) => s.hydrated);
  const loadFiles = useStore((s) => s.loadFiles);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("appearance");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"pilot" | "trace">("pilot");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(328);
  const [splitRatio, setSplitRatio] = useState(0.5);
  const [selection, setSelection] = useState<Selection>(null);
  const [toast, setToast] = useState<string | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ kind: "sidebar" | "split"; start: number; base: number } | null>(null);

  /* hydrate sidebar preference after mount (persisted store) */
  useEffect(() => {
    if (hydrated) setSidebarOpen(useStore.getState().settings.sidebarOpen);
  }, [hydrated]);

  /* shared pad import */
  useEffect(() => {
    if (!hydrated) return;
    if (initialPad) {
      loadFiles(initialPad.files, initialPad.name);
    }
  }, [hydrated, initialPad, loadFiles]);

  /* global hotkeys */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "s") {
        e.preventDefault();
        useStore.getState().saveProject();
        flash("Pad saved locally");
      }
      if (meta && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarOpen((v) => !v);
      }
      if (meta && e.key === ",") {
        e.preventDefault();
        setSettingsTab("appearance");
        setSettingsOpen(true);
      }
      if (e.key === "Escape" && trace.active) {
        useStore.getState().exitTrace();
        setSidebarTab("pilot");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [trace.active]);

  /* lightweight automation hooks — used by the e2e/probe scripts and power users */
  useEffect(() => {
    (window as unknown as { __codepad?: unknown }).__codepad = {
      openSettings: (tab: SettingsTab = "appearance") => {
        setSettingsTab(tab);
        setSettingsOpen(true);
      },
      closeSettings: () => setSettingsOpen(false),
      openTrace: () => openTrace(),
      exitTrace: () => {
        useStore.getState().exitTrace();
        setSidebarTab("pilot");
      },
      setFiles: (files: Partial<{ html: string; css: string; js: string }>) =>
        useStore.getState().setFiles(files),
      setSelection: (s: Selection) => setSelection(s),
      state: () => useStore.getState(),
    };
  }, []);

  /* settings deep-link from Codepilot */
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<SettingsTab>).detail;
      setSettingsTab(detail ?? "ai");
      setSettingsOpen(true);
    };
    window.addEventListener("codepad:open-settings", handler as EventListener);
    return () => window.removeEventListener("codepad:open-settings", handler as EventListener);
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }, []);

  /* drag handling */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!drag.current || !shellRef.current) return;
      if (drag.current.kind === "sidebar") {
        const next = Math.min(560, Math.max(264, drag.current.base + (e.clientX - drag.current.start)));
        setSidebarWidth(next);
      } else {
        const rect = shellRef.current.getBoundingClientRect();
        const usable = rect.width - 6;
        const next = Math.min(0.82, Math.max(0.18, (e.clientX - rect.left) / usable));
        setSplitRatio(next);
      }
    };
    const onUp = () => {
      drag.current = null;
      document.body.style.cursor = "";
      document.body.classList.remove("no-select");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const startDrag = (kind: "sidebar" | "split") => (e: React.PointerEvent) => {
    drag.current = { kind, start: e.clientX, base: kind === "sidebar" ? sidebarWidth : splitRatio };
    document.body.style.cursor = kind === "sidebar" ? "col-resize" : "col-resize";
    document.body.classList.add("no-select");
  };

  const openTrace = () => {
    setSidebarOpen(true);
    setSidebarTab("trace");
    setSidebarWidth((w) => Math.max(w, 420));
  };

  /* widen the sidebar while a reference build is on screen */
  useEffect(() => {
    if (trace.active) {
      setSidebarOpen(true);
      setSidebarTab("trace");
      setSidebarWidth((w) => Math.max(w, 440));
    }
  }, [trace.active]);

  const handleReply = (s: NonNullable<Selection>) => {
    setSelection(s);
    setSidebarOpen(true);
    setSidebarTab("pilot");
  };

  const layout = settings.layout;
  const showEditor = layout !== "preview";
  const showPreview = layout !== "editor";
  const stacked = layout === "vertical";
  /**
   * In the single-pane layouts the editor or preview already owns the whole
   * shell, so Codepilot still rides along — just narrower and over the gutter.
   */
  const showSidebar = sidebarOpen;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--app-bg)] text-[var(--fg)]">
      <Header
        onOpenSettings={() => {
          setSettingsTab("appearance");
          setSettingsOpen(true);
        }}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        sidebarOpen={sidebarOpen}
        onOpenTrace={openTrace}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <div className="flex min-h-0 flex-1">
        {/* sidebar */}
        {showSidebar && (
          <>
            <div
              className="flex min-h-0 shrink-0 flex-col border-r bg-[var(--panel-bg)]"
              style={{ width: sidebarWidth }}
            >
              <div className="flex shrink-0 border-b">
                <button
                  onClick={() => setSidebarTab("pilot")}
                  className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-1.5 text-[11px] font-semibold transition-colors ${
                    sidebarTab === "pilot"
                      ? "border-[var(--accent)] text-[var(--fg)]"
                      : "border-transparent text-[var(--fg-dim)] hover:text-[var(--fg-muted)]"
                  }`}
                  aria-pressed={sidebarTab === "pilot"}
                >
                  <IconSparkles size={11} /> Codepilot
                </button>
                <button
                  onClick={() => setSidebarTab("trace")}
                  className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-1.5 text-[11px] font-semibold transition-colors ${
                    sidebarTab === "trace"
                      ? "border-[var(--accent)] text-[var(--fg)]"
                      : "border-transparent text-[var(--fg-dim)] hover:text-[var(--fg-muted)]"
                  }`}
                  aria-pressed={sidebarTab === "trace"}
                >
                  <IconGhost size={11} /> Trace Mode
                  {trace.reference && <span className="h-1 w-1 rounded-full bg-[var(--accent)]" />}
                </button>
              </div>
              <div className="min-h-0 flex-1">
                {sidebarTab === "trace" || trace.active ? (
                  <TracePanel
                    onExit={() => {
                      useStore.getState().exitTrace();
                      setSidebarTab("pilot");
                    }}
                  />
                ) : (
                  <Codepilot
                    selection={selection}
                    clearSelection={() => setSelection(null)}
                    onClose={() => setSidebarOpen(false)}
                  />
                )}
              </div>
            </div>
            <div
              className="resizer-x"
              onPointerDown={startDrag("sidebar")}
              onDoubleClick={() => setSidebarWidth(328)}
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize Codepilot sidebar"
            />
          </>
        )}

        {/* main shell */}
        <div
          ref={shellRef}
          className={`flex min-h-0 min-w-0 flex-1 ${stacked ? "flex-col" : "flex-row"}`}
        >
          {showEditor && showPreview && (
            <>
              <div
                className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border bg-[var(--panel-bg)]"
                style={
                  stacked
                    ? { height: `${splitRatio * 100}%`, width: "100%" }
                    : { width: `calc(${splitRatio * 100}% - 3px)` }
                }
              >
                <EditorPane
                  onSelectionChange={setSelection}
                  onAskSelection={handleReply}
                  onOpenTrace={openTrace}
                />
              </div>
              <div
                className={stacked ? "resizer-y" : "resizer-x"}
                onPointerDown={startDrag("split")}
                role="separator"
                aria-label="Resize editor and preview"
                aria-orientation={stacked ? "horizontal" : "vertical"}
              />
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border bg-[var(--panel-bg)]">
                <PreviewFrame />
              </div>
            </>
          )}

          {showEditor && !showPreview && (
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border bg-[var(--panel-bg)]">
              <EditorPane onSelectionChange={setSelection} onAskSelection={handleReply} onOpenTrace={openTrace} />
            </div>
          )}

          {showPreview && !showEditor && (
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border bg-[var(--panel-bg)]">
              <PreviewFrame />
            </div>
          )}
        </div>
      </div>

      {/* narrow-screen hint */}
      <div className="hidden" />

      {settingsOpen && (
        <SettingsPanel open={settingsOpen} initialTab={settingsTab} onClose={() => setSettingsOpen(false)} />
      )}
      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}

      {toast && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-[70] -translate-x-1/2 animate-float-in rounded-lg border bg-[var(--panel-bg)] px-3 py-1.5 text-[11.5px] font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
