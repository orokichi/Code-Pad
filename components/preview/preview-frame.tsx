"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStore, type ConsoleEntry, uid } from "@/lib/store";
import { buildPreviewDoc } from "@/lib/preview";
import {
  IconRefresh,
  IconTerminal,
  IconX,
  IconAlert,
  IconExpand,
  IconExternal,
} from "@/components/icons";

const DEVICES = {
  desktop: { label: "Desktop", w: 0, h: 0 },
  laptop: { label: "Laptop", w: 1280, h: 800 },
  tablet: { label: "Tablet", w: 768, h: 1024 },
  phone: { label: "Phone", w: 390, h: 844 },
};

export function PreviewFrame({ className = "" }: { className?: string }) {
  const files = useStore((s) => s.files);
  const settings = useStore((s) => s.settings);
  const pushConsole = useStore((s) => s.pushConsole);
  const clearConsole = useStore((s) => s.clearConsole);
  const consoleEntries = useStore((s) => s.console);
  const [srcDoc, setSrcDoc] = useState("");
  const [showConsole, setShowConsole] = useState(false);
  const [manualKey, setManualKey] = useState(0);
  const [flashing, setFlashing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRun = useRef(true);

  const device = DEVICES[settings.previewDevice] ?? DEVICES.desktop;
  const scale = settings.previewScale / 100;

  /* Debounced rebuilds driven by settings */
  useEffect(() => {
    if (!settings.autoRefresh) return;
    if (timer.current) clearTimeout(timer.current);
    const delay = firstRun.current ? 0 : settings.refreshDelay;
    firstRun.current = false;
    timer.current = setTimeout(() => {
      setSrcDoc(buildPreviewDoc(files));
      setFlashing(true);
      setTimeout(() => setFlashing(false), 260);
    }, delay);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, settings.autoRefresh, settings.refreshDelay]);

  /* Manual refresh, also used when auto-refresh is off */
  useEffect(() => {
    if (manualKey === 0) return;
    setSrcDoc(buildPreviewDoc(files));
    clearConsole();
    setFlashing(true);
    setTimeout(() => setFlashing(false), 260);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualKey]);

  /* Console bridge */
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data;
      if (!d || d.__codepad !== true) return;
      if (d.type === "console") {
        pushConsole({
          id: uid(),
          level: d.level === "debug" ? "log" : d.level,
          args: d.args ?? [],
          at: Date.now(),
        } as ConsoleEntry);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [pushConsole]);

  const errorCount = useMemo(() => consoleEntries.filter((c) => c.level === "error").length, [consoleEntries]);
  const warnCount = useMemo(() => consoleEntries.filter((c) => c.level === "warn").length, [consoleEntries]);

  const frame = (
    <iframe
      title="Live preview"
      srcDoc={srcDoc}
      sandbox="allow-scripts allow-modals allow-forms allow-popups allow-presentation"
      className="h-full w-full border-0 bg-white"
      loading="lazy"
    />
  );

  return (
    <div className={`flex h-full min-h-0 flex-col bg-[var(--panel-bg)] ${className}`}>
      {/* toolbar */}
      <div className="flex h-10 shrink-0 items-center gap-1.5 border-b px-2.5">
        <div className="flex items-center gap-0.5 rounded-lg border p-0.5" role="group" aria-label="Preview device">
          {Object.entries(DEVICES).map(([k, v]) => (
            <button
              key={k}
              onClick={() => useStore.getState().updateSettings({ previewDevice: k as never })}
              className={`rounded-md px-2 py-[3px] text-[11px] font-medium transition-colors ${
                settings.previewDevice === k
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
              aria-pressed={settings.previewDevice === k}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="mx-1 h-5 w-px bg-[var(--border)]" />

        <label className="flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
          <span className="tabular-nums">{settings.previewScale}%</span>
          <input
            type="range"
            min={50}
            max={150}
            step={5}
            value={settings.previewScale}
            onChange={(e) => useStore.getState().updateSettings({ previewScale: Number(e.target.value) })}
            className="w-16"
            aria-label="Preview zoom"
          />
        </label>

        <div className="ml-auto flex items-center gap-1">
          {!settings.autoRefresh && (
            <span className="rounded-md bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
              Live off
            </span>
          )}
          <button
            className="icon-btn tip h-7 w-7"
            data-tip="Reload preview"
            onClick={() => setManualKey((k) => k + 1)}
            aria-label="Reload preview"
          >
            <IconRefresh size={14} />
          </button>
          <button
            className={`icon-btn tip relative h-7 w-7 ${showConsole ? "bg-[var(--accent)]/12 text-[var(--accent)]" : ""}`}
            data-tip="Console"
            onClick={() => setShowConsole((v) => !v)}
            aria-label="Toggle console"
            aria-pressed={showConsole}
          >
            <IconTerminal size={14} />
            {(errorCount > 0 || warnCount > 0) && (
              <span
                className={`absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-[3px] text-[8.5px] font-bold text-white ${
                  errorCount ? "bg-rose-500" : "bg-amber-500"
                }`}
              >
                {errorCount || warnCount}
              </span>
            )}
          </button>
          <button
            className="icon-btn tip h-7 w-7"
            data-tip="Open preview in new tab"
            onClick={() => {
              const w = window.open("", "_blank");
              if (w) {
                w.document.open();
                w.document.write(srcDoc);
                w.document.close();
              }
            }}
            aria-label="Open preview in new tab"
          >
            <IconExternal size={14} />
          </button>
        </div>
      </div>

      {/* stage */}
      <div
        className={`relative min-h-0 flex-1 overflow-auto ${
          settings.previewBackdrop === "dots"
            ? "dotted-bg"
            : settings.previewBackdrop === "stage"
              ? "bg-[linear-gradient(160deg,color-mix(in_oklab,var(--accent)_8%,var(--app-bg)),var(--app-bg)_60%)]"
              : ""
        } flex items-start justify-center p-3 transition-colors`}
      >
        <div
          className="relative h-full w-full overflow-hidden bg-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_18px_44px_-24px_rgba(0,0,0,0.45)] ring-1 ring-black/5 transition-all duration-300"
          style={
            device.w
              ? {
                  width: `${device.w}px`,
                  height: device.h ? `${Math.min(device.h, 1100)}px` : "100%",
                  maxWidth: `${100 / scale}%`,
                  maxHeight: "100%",
                  borderRadius: settings.previewDevice === "phone" ? "26px" : "10px",
                  transform: `scale(${scale})`,
                  transformOrigin: "top center",
                  marginBottom: device.h ? `${-Math.max(0, (1 - scale) * device.h)}px` : 0,
                }
              : { borderRadius: "8px", transform: `scale(${scale})`, transformOrigin: "top center" }
          }
        >
          {frame}
          {settings.previewDevice === "phone" && (
            <div className="pointer-events-none absolute left-1/2 top-1.5 h-1.5 w-16 -translate-x-1/2 rounded-full bg-black/70" />
          )}
          {flashing && (
            <div className="pointer-events-none absolute inset-0 bg-[var(--accent)]/10 transition-opacity duration-200" />
          )}
        </div>
      </div>

      {/* console */}
      {showConsole && settings.showConsole && (
        <div className="flex h-44 shrink-0 flex-col border-t bg-[var(--panel-2)]">
          <div className="flex h-8 items-center gap-2 px-3">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Console
            </span>
            <span className="rounded-full bg-[var(--fg)]/6 px-1.5 text-[10px] tabular-nums text-[var(--fg-muted)]">
              {consoleEntries.length}
            </span>
            <div className="ml-auto flex items-center gap-1">
              <button className="btn btn-ghost h-6 px-2 text-[11px]" onClick={clearConsole}>
                Clear
              </button>
              <button className="icon-btn h-6 w-6" onClick={() => setShowConsole(false)} aria-label="Hide console">
                <IconX size={13} />
              </button>
            </div>
          </div>
          <div className="thin-scroll min-h-0 flex-1 overflow-auto border-t px-2 py-1 font-mono text-[11.5px] leading-relaxed">
            {consoleEntries.length === 0 ? (
              <p className="px-2 py-3 text-[var(--fg-dim)]">
                Console output from <code>console.log()</code> and runtime errors appears here.
              </p>
            ) : (
              consoleEntries.slice(-120).map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-start gap-2 rounded px-1.5 py-[3px] ${
                    entry.level === "error"
                      ? "bg-rose-500/8 text-rose-600 dark:text-rose-400"
                      : entry.level === "warn"
                        ? "bg-amber-500/8 text-amber-700 dark:text-amber-400"
                        : "text-[var(--fg)]"
                  }`}
                >
                  <span className="w-3 shrink-0 opacity-60">
                    {entry.level === "error" ? (
                      <IconAlert size={11} />
                    ) : entry.level === "warn" ? "▲" : "›"}
                  </span>
                  <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                    {entry.args.join(" ")}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
