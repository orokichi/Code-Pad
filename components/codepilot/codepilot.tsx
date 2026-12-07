"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore, uid, type ChatMessage, type PaneKind } from "@/lib/store";
import {
  streamChat,
  extractPlan,
  applyPlan,
  fileLabel,
  fileFence,
  systemPrompt,
  type AskMode,
  type Msg,
  type EditPlan,
} from "@/lib/ai";
import { getModel, MODEL_SHORT } from "@/lib/models";
import {
  IconSend,
  IconStop,
  IconSparkles,
  IconX,
  IconTrash,
  IconCopy,
  IconCheck,
  IconPlus,
  IconMic,
  IconChevron,
  IconCode,
  IconInfo,
  IconAlert,
  IconGhost,
  IconExpand,
} from "@/components/icons";
import { renderMarkdown } from "@/lib/markdown";

export type Selection = { pane: PaneKind; text: string; from: number; to: number } | null;

const QUICK: { label: string; mode: AskMode; prompt: string }[] = [
  { label: "Explain selection", mode: "explain", prompt: "Explain this code simply." },
  { label: "Fix bugs", mode: "review", prompt: "Review the code and fix any bugs." },
  { label: "Improve design", mode: "edit", prompt: "Make the design more polished and accessible." },
  { label: "Add animation", mode: "edit", prompt: "Add a tasteful entrance animation." },
  { label: "Responsive", mode: "edit", prompt: "Make the layout fully responsive." },
];

export function Codepilot({
  onClose,
  selection,
  clearSelection,
}: {
  onClose?: () => void;
  selection: Selection;
  clearSelection: () => void;
}) {
  const settings = useStore((s) => s.settings);
  const apiKey = useStore((s) => s.apiKey);
  const messages = useStore((s) => s.messages);
  const addMessage = useStore((s) => s.addMessage);
  const updateMessage = useStore((s) => s.updateMessage);
  const clearMessages = useStore((s) => s.clearMessages);
  const files = useStore((s) => s.files);
  const setFiles = useStore((s) => s.setFiles);

  const [input, setInput] = useState("");
  const [mode, setMode] = useState<AskMode>("chat");
  const [busy, setBusy] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [modelOpen, setModelOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const modeRef = useRef<AskMode>("chat");
  const model = getModel(settings.model);

  // keep the latest async callback input without re-creating send() mid-stream
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    if (selection) {
      setMode("chat");
    }
  }, [selection]);

  useEffect(() => {
    if (selection) inputRef.current?.focus();
  }, [selection]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: busy ? "auto" : "smooth" });
  }, [messages, busy]);

  const hasKey = Boolean(apiKey);
  const connected = hasKey || false;

  const send = useCallback(
    async (text: string, forcedMode?: AskMode) => {
      const trimmed = text.trim();
      if (!trimmed || busy) return;
      if (!hasKey) {
        setNotice("Connect a Groq API key in Settings → Codepilot to start chatting.");
        return;
      }
      setNotice(null);

      const useMode: AskMode = forcedMode ?? modeRef.current;
      const userMsg: ChatMessage = {
        id: uid(),
        role: "user",
        content: trimmed,
        createdAt: Date.now(),
        contextLabel: selection ? fileLabel(selection.pane) : undefined,
      };
      const assistant: ChatMessage = {
        id: uid(),
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        model: settings.model,
      };
      addMessage(userMsg);
      addMessage(assistant);
      setInput("");
      setBusy(true);
      setStreamingId(assistant.id);

      const historyMsgs: Msg[] = messages.slice(-8).map((m) => ({
        role: m.role === "system" ? "assistant" : m.role,
        content: m.content,
      }));

      const userParts: string[] = [];
      if (useMode !== "chat" || settings.includeContext) {
        userParts.push(fileFence(files, settings.includeContext ? selection : selection));
      }
      userParts.push(`---\nUser request: ${trimmed}`);

      const payload: Msg[] = [
        { role: "system", content: systemPrompt(useMode === "trace" ? "trace" : useMode, settings.tone) },
        ...historyMsgs,
        { role: "user", content: userParts.join("\n\n") },
      ];

      const controller = new AbortController();
      abortRef.current = controller;
      let acc = "";

      streamChat(
        {
          apiKey,
          model: settings.model,
          messages: payload,
          temperature: settings.temperature,
          topP: settings.topP,
          maxTokens: settings.maxTokens,
          signal: controller.signal,
          json: useMode === "trace",
        },
        {
          onDelta: (d) => {
            acc += d;
            const { prose } = extractPlan(acc);
            updateMessage(assistant.id, { content: prose || acc });
          },
          onDone: (full) => {
            const text = full || acc;
            const { plan, prose } = extractPlan(text);
            const patch: Partial<ChatMessage> = { content: prose || text };
            if (plan) {
              patch.plan = plan;
              patch.pendingFiles = planToFiles(files, plan);
              if (settings.autoApply) {
                const res = applyPlan(files, plan);
                setFiles(res.files);
                patch.content =
                  (prose || text) +
                  `\n\n_Applied ${res.applied} edit${res.applied === 1 ? "" : "s"}${
                    res.failed.length ? ` · ${res.failed.length} could not be matched` : ""
                  }._`;
                patch.applied = true;
                patch.pendingFiles = undefined;
                patch.plan = undefined;
              }
            }
            updateMessage(assistant.id, patch);
            setBusy(false);
            setStreamingId(null);
            abortRef.current = null;
          },
          onError: (msg) => {
            updateMessage(assistant.id, { content: msg, error: true });
            setBusy(false);
            setStreamingId(null);
            abortRef.current = null;
          },
        }
      );
    },
    [
      addMessage,
      apiKey,
      busy,
      files,
      hasKey,
      messages,
      selection,
      setFiles,
      settings,
      updateMessage,
    ]
  );

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setStreamingId(null);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void send(input);
    }
  };

  const applyToFiles = (id: string, plan: EditPlan) => {
    const res = applyPlan(files, plan);
    setFiles(res.files);
    const prev = messages.find((m) => m.id === id)?.content ?? "";
    updateMessage(id, {
      applied: true,
      plan: undefined,
      pendingFiles: undefined,
      content:
        prev +
        `\n\n_Applied ${res.applied} edit${res.applied === 1 ? "" : "s"}.${
          res.failed.length ? ` ${res.failed.length} could not be matched automatically.` : ""
        }_`,
    });
  };

  /* ── Voice input (Groq Whisper) ── */
  const toggleRecord = async () => {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    if (!hasKey) {
      setNotice("Add your Groq key to use Whisper dictation.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream, { mimeType: pickMime() });
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = async () => {
        setRecording(false);
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType });
        if (blob.size < 800) return;
        setNotice("Transcribing with " + MODEL_SHORT[settings.whisperModel] + "…");
        try {
          const fd = new FormData();
          fd.append("file", blob, "clip.webm");
          fd.append("model", settings.whisperModel);
          const res = await fetch("/api/ai/transcribe", {
            method: "POST",
            headers: { "x-groq-key": apiKey },
            body: fd,
          });
          const json = await res.json();
          if (!res.ok) throw new Error(json?.error?.message ?? "Transcription failed");
          setInput((v) => (v ? v + " " : "") + (json.text ?? "").trim());
          setNotice(null);
        } catch (e) {
          setNotice((e as Error).message);
        }
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch {
      setNotice("Microphone permission was denied.");
    }
  };

  const modelMenu = (
    <ModelMenu
      open={modelOpen}
      onClose={() => setModelOpen(false)}
      current={settings.model}
      onPick={(id) => {
        useStore.getState().updateSettings({ model: id });
        setModelOpen(false);
      }}
    />
  );

  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-[var(--panel-bg)]">
      {/* header */}
      <div className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
        <div className="relative flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent)]/12 text-[var(--accent)]">
          <IconSparkles size={14} />
          {busy && (
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse-soft rounded-full bg-[var(--accent)]" />
          )}
        </div>
        <div className="min-w-0 leading-tight">
          <p className="text-[12.5px] font-semibold tracking-tight">Codepilot</p>
          <p className="truncate text-[10px] text-[var(--fg-muted)]">
            {connected ? `${model.name} · Groq` : "Not connected"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          <button className="icon-btn tip h-7 w-7" data-tip="New chat" onClick={clearMessages} aria-label="New chat">
            <IconPlus size={14} />
          </button>
          <button
            className="icon-btn tip h-7 w-7"
            data-tip="Settings"
            onClick={() => window.dispatchEvent(new CustomEvent("codepad:open-settings", { detail: "ai" }))}
            aria-label="Open Codepilot settings"
          >
            <IconInfo size={14} />
          </button>
          {onClose && (
            <button className="icon-btn tip h-7 w-7" data-tip="Hide Codepilot" onClick={onClose} aria-label="Hide Codepilot">
              <IconX size={14} />
            </button>
          )}
        </div>
      </div>

      {/* model chip row */}
      <div className="relative flex items-center gap-1.5 border-b px-2.5 py-1.5">
        <button
          onClick={() => setModelOpen((v) => !v)}
          className="flex h-6 items-center gap-1 rounded-md border bg-[var(--panel-2)] px-1.5 text-[10.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--fg)]/5"
          aria-haspopup="listbox"
          aria-expanded={modelOpen}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          {model.name}
          <IconChevron size={11} className="text-[var(--fg-muted)]" />
        </button>
        <span className="text-[10px] text-[var(--fg-dim)]">{model.speed ?? ""}</span>
        <div className="ml-auto flex items-center gap-0.5">
          {(["chat", "explain", "edit", "review"] as AskMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-md px-1.5 py-[3px] text-[10px] font-medium capitalize transition-colors ${
                mode === m ? "bg-[var(--fg)]/10 text-[var(--fg)]" : "text-[var(--fg-dim)] hover:text-[var(--fg)]"
              }`}
              aria-pressed={mode === m}
            >
              {m}
            </button>
          ))}
        </div>
        {modelMenu}
      </div>

      {/* messages */}
      <div ref={scrollRef} className="thin-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {messages.length === 0 ? (
          <EmptyState
            onPick={(p, m) => {
              setMode(m);
              modeRef.current = m;
              setInput(p);
              inputRef.current?.focus();
            }}
            onSend={(p, m) => {
              setMode(m);
              modeRef.current = m;
              void send(p, m);
            }}
            hasSelection={Boolean(selection)}
            connected={connected}
          />
        ) : (
          <div className="flex flex-col gap-3.5">
            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                streaming={streamingId === m.id}
                onApply={() => {
                  if (m.plan) applyToFiles(m.id, m.plan);
                }}
                onRetry={() => {
                  const prev = [...messages].reverse().find((x) => x.role === "user");
                  if (prev) void send(prev.content);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* notice */}
      {notice && (
        <div className="mx-2.5 mb-1 flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/8 px-2 py-1.5 text-[11px] text-amber-700 dark:text-amber-400">
          <IconAlert size={12} className="mt-px shrink-0" />
          <span className="flex-1">{notice}</span>
          <button onClick={() => setNotice(null)} aria-label="Dismiss">
            <IconX size={11} />
          </button>
        </div>
      )}

      {/* selection context */}
      {selection ? (
        <div className="mx-2.5 mb-1.5 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent)]/6">
          <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
            <IconCode size={11} />
            {fileLabel(selection.pane)}
            <span className="font-normal normal-case tracking-normal text-[var(--fg-muted)]">
              · {selection.text.split("\n").length} lines in context
            </span>
            <button className="ml-auto text-[var(--fg-muted)] hover:text-[var(--fg)]" onClick={clearSelection} aria-label="Clear selection context">
              <IconX size={11} />
            </button>
          </div>
          <pre className="max-h-14 overflow-hidden px-2 pb-1.5 font-mono text-[10.5px] leading-snug text-[var(--fg-muted)] whitespace-pre-wrap break-words">
            {selection.text.slice(0, 160)}
            {selection.text.length > 160 ? "…" : ""}
          </pre>
        </div>
      ) : null}

      {/* composer */}
      <div className="shrink-0 border-t p-2.5">
        <div className="rounded-xl border bg-[var(--panel-2)] transition-colors focus-within:border-[var(--accent)]/60 focus-within:bg-[var(--panel-bg)]">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              modeRef.current = mode;
            }}
            onKeyDown={onKeyDown}
            placeholder={
              connected
                ? "Ask about your code…  (⌘↵ to send)"
                : "Connect Groq in Settings to chat…"
            }
            rows={2}
            className="thin-scroll block max-h-40 w-full resize-none bg-transparent px-2.5 pt-2 text-[12.5px] leading-relaxed outline-none placeholder:text-[var(--fg-dim)]"
            aria-label="Message Codepilot"
          />
          <div className="flex items-center gap-1 px-1.5 pb-1.5">
            <button
              className={`icon-btn tip h-6 w-6 ${recording ? "bg-rose-500/15 text-rose-500" : ""}`}
              data-tip={recording ? "Stop dictation" : "Dictate (Whisper)"}
              onClick={toggleRecord}
              aria-label="Dictate with Whisper"
              aria-pressed={recording}
            >
              <IconMic size={13} />
            </button>
            <span className="text-[9.5px] text-[var(--fg-dim)]">
              {mode} · {MODEL_SHORT[settings.model]}
            </span>
            <div className="ml-auto flex items-center gap-1">
              {busy ? (
                <button className="btn h-6 gap-1 px-2 text-[11px]" onClick={stop} aria-label="Stop generating">
                  <IconStop size={11} /> Stop
                </button>
              ) : (
                <button
                  className="btn btn-primary h-6 gap-1 px-2 text-[11px]"
                  onClick={() => void send(input)}
                  disabled={!input.trim()}
                  aria-label="Send message"
                >
                  <IconSend size={11} /> Send
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-1 px-0.5 text-[9.5px] text-[var(--fg-dim)]">
          {selection ? "Selected code is attached as context." : "Select code in the editor to focus the prompt."}
        </p>
      </div>
    </aside>
  );
}

function pickMime() {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c)) return c;
  }
  return "audio/webm";
}

/* ─────────────────────────── sub components ─────────────────────────── */

function planToFiles(files: Record<string, string>, plan: EditPlan) {
  const res = applyPlan(files as never, plan);
  return res.files;
}

function EmptyState({
  onSend,
  onPick,
  hasSelection,
  connected,
}: {
  onSend: (prompt: string, mode: AskMode) => void;
  onPick: (prompt: string, mode: AskMode) => void;
  hasSelection: boolean;
  connected: boolean;
}) {
  return (
    <div className="animate-float-in">
      <div className="mb-3 rounded-xl border bg-[var(--panel-2)] p-3">
        <p className="text-[12.5px] font-semibold">
          {connected ? "Hi, I'm Codepilot." : "Codepilot needs a key."}
        </p>
        <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--fg-muted)]">
          {connected
            ? "I can explain, refactor and rewrite the code in your pads. Select a snippet first and I'll use it as context."
            : "Open Settings → Codepilot, paste a Groq Console API key (console.groq.com/keys) and pick a model. Or set GROQ_API_KEY on the server."}
        </p>
      </div>
      <p className="mb-1.5 px-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-dim)]">
        {hasSelection ? "Work on your selection" : "Try a prompt"}
      </p>
      <div className="flex flex-col gap-1">
        {QUICK.map((q) => (
          <button
            key={q.label}
            onClick={() => onSend(q.prompt, q.mode)}
            className="group flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left text-[11.5px] text-[var(--fg)] transition-colors hover:border-[var(--border)] hover:bg-[var(--panel-2)]"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[var(--fg)]/6 text-[var(--fg-muted)] group-hover:text-[var(--accent)]">
              <IconSparkles size={11} />
            </span>
            {q.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  streaming,
  onApply,
  onRetry,
}: {
  message: ChatMessage;
  streaming: boolean;
  onApply: () => void;
  onRetry: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const hasPlan = Boolean(message.pendingFiles);

  return (
    <div className={`animate-float-in ${isUser ? "" : ""}`}>
      {isUser ? (
        <div className="flex flex-col items-end gap-1">
          {message.contextLabel && (
            <span className="flex items-center gap-1 rounded-full bg-[var(--fg)]/6 px-1.5 py-0.5 text-[9.5px] text-[var(--fg-muted)]">
              <IconCode size={9} /> {message.contextLabel}
            </span>
          )}
          <div className="max-w-[92%] rounded-xl rounded-br-md bg-[var(--accent)] px-2.5 py-1.5 text-[12.5px] leading-relaxed text-[var(--accent-fg)] whitespace-pre-wrap break-words">
            {message.content}
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <div
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
              message.error ? "bg-rose-500/12 text-rose-500" : "bg-[var(--accent)]/12 text-[var(--accent)]"
            }`}
          >
            {message.error ? <IconAlert size={11} /> : <IconSparkles size={11} />}
          </div>
          <div className="min-w-0 flex-1">
            {message.content ? (
              <div className="ai-prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }} />
            ) : (
              <span className="inline-flex items-center gap-1 text-[11.5px] text-[var(--fg-muted)]">
                <span className="h-1 w-1 animate-pulse-soft rounded-full bg-[var(--accent)]" />
                <span className="h-1 w-1 animate-pulse-soft rounded-full bg-[var(--accent)] [animation-delay:150ms]" />
                <span className="h-1 w-1 animate-pulse-soft rounded-full bg-[var(--accent)] [animation-delay:300ms]" />
                thinking
              </span>
            )}

            {streaming && (
              <span className="ml-0.5 inline-block h-3 w-[2px] animate-blink bg-[var(--accent)] align-middle" />
            )}

            {hasPlan && !message.applied && (
              <div className="mt-2 rounded-lg border border-[var(--accent)]/35 bg-[var(--accent)]/6 p-2">
                <p className="flex items-center gap-1 text-[10.5px] font-semibold text-[var(--accent)]">
                  <IconGhost size={11} /> Ready to edit your pad
                </p>
                <div className="mt-1 flex gap-1">
                  <button className="btn btn-primary h-6 gap-1 px-2 text-[10.5px]" onClick={onApply}>
                    <IconCheck size={10} /> Apply changes
                  </button>
                  <span className="self-center text-[9.5px] text-[var(--fg-muted)]">
                    {Object.keys(message.pendingFiles ?? {}).join(" · ")}
                  </span>
                </div>
              </div>
            )}

            {message.applied && (
              <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-[var(--accent)]">
                <IconCheck size={10} /> Applied to your pad
              </p>
            )}

            {!streaming && !message.error && message.content && (
              <div className="mt-1 flex items-center gap-1 opacity-70 transition-opacity hover:opacity-100">
                <button
                  className="icon-btn h-5 w-5"
                  aria-label="Copy reply"
                  onClick={async () => {
                    await navigator.clipboard.writeText(message.content);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                  }}
                >
                  {copied ? <IconCheck size={11} /> : <IconCopy size={11} />}
                </button>
                <button className="icon-btn h-5 w-5" aria-label="Regenerate" onClick={onRetry}>
                  <IconSparkles size={11} />
                </button>
                <span className="text-[9px] text-[var(--fg-dim)]">{MODEL_SHORT[message.model ?? ""] ?? ""}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ModelMenu({
  open,
  onClose,
  current,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  current: string;
  onPick: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open, onClose]);

  if (!open) return null;
  const models = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "llama-3.1-8b-instant", "llama-3.3-70b-versatile"];

  return (
    <div
      ref={ref}
      role="listbox"
      className="absolute left-2 top-[calc(100%+2px)] z-40 w-64 animate-float-in overflow-hidden rounded-xl border bg-[var(--panel-bg)] shadow-xl"
    >
      {models.map((id) => {
        const m = getModel(id);
        return (
          <button
            key={id}
            role="option"
            aria-selected={current === id}
            onClick={() => onPick(id)}
            className={`flex w-full items-start gap-2 px-2.5 py-2 text-left transition-colors hover:bg-[var(--fg)]/6 ${
              current === id ? "bg-[var(--accent)]/8" : ""
            }`}
          >
            <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${current === id ? "bg-[var(--accent)]" : "bg-[var(--fg-dim)]"}`} />
            <span className="min-w-0">
              <span className="block text-[11.5px] font-semibold">{m.name}</span>
              <span className="block truncate text-[10px] text-[var(--fg-muted)]">{m.tagline}</span>
            </span>
            <span className="ml-auto shrink-0 text-[9.5px] text-[var(--fg-dim)]">{m.speed}</span>
          </button>
        );
      })}
    </div>
  );
}
