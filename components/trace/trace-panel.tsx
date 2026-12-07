"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStore, type PaneKind } from "@/lib/store";
import { streamChat, parseTrace, similarity, systemPrompt } from "@/lib/ai";
import { RefView } from "@/components/editor/ref-view";
import {
  IconSparkles,
  IconGhost,
  IconX,
  IconArrowRight,
  IconAlert,
  IconWand,
  IconCheck,
  IconCopy,
  IconRefresh,
} from "@/components/icons";

const IDEAS = [
  "A pomodoro timer with a circular progress ring",
  "A weather card whose gradient shifts with temperature",
  "A pricing table with a monthly / yearly toggle",
  "A kanban board with draggable cards",
  "An animated login form with floating labels",
];

const PANE_META: Record<PaneKind, { label: string; tint: string }> = {
  html: { label: "index.html", tint: "#f97316" },
  css: { label: "style.css", tint: "#3b82f6" },
  js: { label: "script.js", tint: "#eab308" },
};

export function TracePanel({ onExit }: { onExit: () => void }) {
  const trace = useStore((s) => s.trace);
  const files = useStore((s) => s.files);
  const settings = useStore((s) => s.settings);
  const apiKey = useStore((s) => s.apiKey);
  const setTraceReference = useStore((s) => s.setTraceReference);
  const setTraceLoading = useStore((s) => s.setTraceLoading);
  const setTraceError = useStore((s) => s.setTraceError);
  const setActivePane = useStore((s) => s.setActivePane);

  const [prompt, setPrompt] = useState(trace.prompt || "");
  const [pane, setPane] = useState<PaneKind>("html");
  const [showGhost, setShowGhost] = useState(true);
  const [plan, setPlan] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [ratio, setRatio] = useState(0.55);
  const abortRef = useRef<AbortController | null>(null);
  const splitRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (!trace.active) {
      setPlan([]);
      setError(null);
    }
  }, [trace.active]);

  /* keep the editor on the same pane as the reference */
  useEffect(() => {
    setActivePane(pane);
  }, [pane, setActivePane]);

  /* vertical drag between reference and user code is horizontal-space limited,
     so use a horizontal split inside the sidebar */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current || !splitRef.current) return;
      const rect = splitRef.current.getBoundingClientRect();
      const next = Math.min(0.8, Math.max(0.25, (e.clientY - rect.top) / rect.height));
      setRatio(next);
    };
    const onUp = () => {
      dragging.current = false;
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

  const reference = trace.reference;
  const refCode = reference ? reference[pane] : "";
  const mine = files[pane];
  const score = useMemo(() => (refCode ? similarity(mine, refCode) : 0), [mine, refCode]);

  const generate = async (text: string) => {
    const q = text.trim();
    if (!q) return;
    if (!apiKey) {
      setError("Add your Groq key in Settings → Codepilot first.");
      return;
    }
    setError(null);
    setBusy(true);
    setPlan([]);
    useStore.getState().startTrace(q);
    setTraceLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let acc = "";

    streamChat(
      {
        apiKey,
        model: settings.model,
        messages: [
          { role: "system", content: systemPrompt("trace", settings.tone) },
          {
            role: "user",
            content: `Build this for me: ${q}\n\nReturn ONLY the JSON object described in your instructions.`,
          },
        ],
        temperature: Math.max(0.2, settings.temperature),
        maxTokens: Math.max(2048, settings.maxTokens),
        signal: controller.signal,
        json: true,
      },
      {
        onDelta: (d) => {
          acc += d;
        },
        onDone: (full) => {
          const parsed = parseTrace(full || acc);
          setBusy(false);
          if (!parsed) {
            const msg = "Could not read the reference solution. Try again, or pick a stronger model.";
            setTraceError(msg);
            setError(msg);
            return;
          }
          setTraceReference({ html: parsed.html, css: parsed.css, js: parsed.js });
          setPlan(parsed.plan);
        },
        onError: (m) => {
          setBusy(false);
          setTraceError(m);
          setError(m);
        },
      }
    );
  };

  const regenerate = (q: string) => {
    abortRef.current?.abort();
    useStore.getState().exitTrace();
    setTimeout(() => void generate(q), 40);
  };

  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-[var(--panel-bg)]">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent)]/12 text-[var(--accent)]">
          <IconGhost size={14} />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="text-[12.5px] font-semibold tracking-tight">Trace Mode</p>
          <p className="truncate text-[10px] text-[var(--fg-muted)]">
            {reference ? trace.prompt : "Learn by tracing a reference"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          {reference && (
            <button
              className="icon-btn tip h-7 w-7"
              data-tip="Start over"
              onClick={() => regenerate(prompt)}
              aria-label="Generate a new reference"
            >
              <IconRefresh size={13} />
            </button>
          )}
          <button className="icon-btn h-7 w-7" onClick={onExit} aria-label="Close Trace Mode">
            <IconX size={14} />
          </button>
        </div>
      </div>

      {!reference ? (
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto p-3">
          <div className="rounded-xl border bg-[var(--panel-2)] p-3">
            <p className="text-[12px] font-semibold">What do you want to build?</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--fg-muted)]">
              Describe a small site or component. Codepilot writes a clean reference solution here in
              the sidebar — you rebuild it in the editor on the right, with ghost hints.
            </p>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void generate(prompt);
                }
              }}
              rows={3}
              placeholder="e.g. A landing page for a coffee subscription with three pricing tiers"
              className="field mt-2 resize-none text-[12px]"
              aria-label="Trace Mode prompt"
            />
            <button
              className="btn btn-primary mt-2 h-8 w-full gap-1.5 text-[12px]"
              onClick={() => void generate(prompt)}
              disabled={busy || !prompt.trim()}
            >
              {busy ? (
                <>
                  <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-current" />
                  Writing the reference…
                </>
              ) : (
                <>
                  <IconSparkles size={13} /> Generate reference
                </>
              )}
            </button>
            {busy && (
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--fg)]/8">
                <div className="h-full w-1/3 animate-[shimmer_2s_linear_infinite] bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent bg-[length:200%_100%]" />
              </div>
            )}
          </div>

          {error && (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/8 px-2 py-1.5 text-[10.5px] text-rose-500">
              <IconAlert size={11} className="mt-px shrink-0" />
              <span className="flex-1">{error}</span>
            </p>
          )}

          <p className="mb-1.5 mt-4 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-dim)]">
            Need an idea?
          </p>
          <div className="flex flex-col gap-1">
            {IDEAS.map((idea) => (
              <button
                key={idea}
                onClick={() => {
                  setPrompt(idea);
                  void generate(idea);
                }}
                className="group flex items-start gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left text-[11px] leading-snug text-[var(--fg)] transition-colors hover:border-[var(--border)] hover:bg-[var(--panel-2)]"
              >
                <IconArrowRight size={11} className="mt-0.5 shrink-0 text-[var(--fg-dim)] group-hover:text-[var(--accent)]" />
                {idea}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-dashed p-2.5 text-[10px] leading-relaxed text-[var(--fg-muted)]">
            <p className="mb-1 font-semibold text-[var(--fg)]">How it works</p>
            <ol className="list-decimal space-y-0.5 pl-3.5">
              <li>Codepilot generates a reference build.</li>
              <li>The reference sits behind your code as ghost text.</li>
              <li>Type your own version in the editor — matching lines turn green.</li>
              <li>Toggle Ghost off to test yourself from memory.</li>
            </ol>
          </div>
        </div>
      ) : (
        <>
          {/* score */}
          <div className="shrink-0 border-b px-3 py-2">
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="font-medium text-[var(--fg-muted)]">
                Match · {PANE_META[pane].label}
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  score > 75 ? "text-[var(--accent)]" : score > 40 ? "text-amber-500" : "text-rose-500"
                }`}
              >
                {score}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--fg)]/8">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                style={{ width: `${score}%` }}
              />
            </div>
          </div>

          {/* pane + ghost controls */}
          <div className="flex shrink-0 items-center gap-1 border-b px-2 py-1.5">
            {(Object.keys(PANE_META) as PaneKind[]).map((p) => (
              <button
                key={p}
                onClick={() => setPane(p)}
                className={`flex items-center gap-1 rounded-md px-1.5 py-[3px] text-[10.5px] font-medium transition-colors ${
                  pane === p ? "bg-[var(--accent)]/12 text-[var(--accent)]" : "text-[var(--fg-muted)] hover:bg-[var(--fg)]/5"
                }`}
                aria-pressed={pane === p}
              >
                <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: PANE_META[p].tint }} />
                {p.toUpperCase()}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-1">
              <button
                className="icon-btn h-6 w-6"
                aria-label="Copy reference"
                onClick={async () => {
                  await navigator.clipboard.writeText(refCode);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1400);
                }}
              >
                {copied ? <IconCheck size={11} className="text-[var(--accent)]" /> : <IconCopy size={11} />}
              </button>
              <button
                onClick={() => setShowGhost((v) => !v)}
                className={`tip flex h-6 items-center gap-1 rounded-md border px-1.5 text-[10px] font-medium ${
                  showGhost
                    ? "border-[var(--accent)]/40 bg-[var(--accent)]/8 text-[var(--accent)]"
                    : "text-[var(--fg-muted)]"
                }`}
                data-tip={showGhost ? "Hide the reference" : "Show the reference"}
                aria-pressed={showGhost}
              >
                <IconGhost size={11} /> {showGhost ? "On" : "Off"}
              </button>
            </div>
          </div>

          {/* split: reference (top) / steps (bottom) */}
          <div ref={splitRef} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0" style={{ height: `${ratio * 100}%` }}>
              {showGhost ? (
                <RefView
                  code={refCode}
                  userCode={mine}
                  language={pane}
                  fontSize={Math.max(9.5, settings.fontSize - 2.5)}
                  lineHeight={1.6}
                  showDiff={settings.ghostShowDiff}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
                  <IconGhost size={22} className="text-[var(--fg-dim)]" />
                  <p className="text-[11px] leading-relaxed text-[var(--fg-muted)]">
                    Reference hidden. Try writing it from memory — turn the ghost back on when you want
                    a hint.
                  </p>
                  <button className="btn h-6 text-[10.5px]" onClick={() => setShowGhost(true)}>
                    Show reference
                  </button>
                </div>
              )}
            </div>
            <div
              className="resizer-y"
              onPointerDown={() => {
                dragging.current = true;
                document.body.style.cursor = "row-resize";
                document.body.classList.add("no-select");
              }}
              role="separator"
              aria-label="Resize reference view"
            />
            <div className="thin-scroll min-h-0 flex-1 overflow-y-auto p-2.5">
              {plan.length > 0 ? (
                <>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-dim)]">
                    Your steps
                  </p>
                  <ol className="flex flex-col gap-1.5">
                    {plan.map((step, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[10.5px] leading-snug text-[var(--fg-muted)]">
                        <span className="mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[8.5px] font-bold text-[var(--accent)]">
                          {i + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="text-[10.5px] leading-relaxed text-[var(--fg-muted)]">
                  Compare your code with the reference. Lines you have not written yet are flagged in
                  amber.
                </p>
              )}
              <button
                className="btn mt-2 h-6 w-full gap-1 text-[10.5px]"
                onClick={() => {
                  useStore.getState().setFiles({
                    html: reference.html,
                    css: reference.css,
                    js: reference.js,
                  });
                }}
              >
                <IconWand size={11} /> Load reference into my pad
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
