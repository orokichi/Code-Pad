"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import {
  ACCENTS,
  FONT_STACKS,
  DENSITY_LABEL,
  LAYOUT_LABEL,
  type LayoutMode,
  type Density,
  type CursorStyle,
  type PanelOrder,
  type ThemeMode,
} from "@/lib/settings";
import { CHAT_MODELS, SPEECH_MODELS, getModel } from "@/lib/models";
import {
  IconX,
  IconSun,
  IconMoon,
  IconAuto,
  IconKey,
  IconCheck,
  IconAlert,
  IconSettings,
  IconCode,
  IconEye,
  IconSparkles,
  IconFolder,
  IconTrash,
  IconExternal,
  IconInfo,
  IconTerminal,
} from "@/components/icons";

export type SettingsTab = "appearance" | "editor" | "preview" | "ai" | "workspace";

const TABS: { id: SettingsTab; label: string; icon: (p: { size?: number }) => React.ReactElement }[] = [
  { id: "appearance", label: "Appearance", icon: (p) => <IconSun {...p} /> },
  { id: "editor", label: "Editor", icon: (p) => <IconCode {...p} /> },
  { id: "preview", label: "Preview", icon: (p) => <IconEye {...p} /> },
  { id: "ai", label: "Codepilot", icon: (p) => <IconSparkles {...p} /> },
  { id: "workspace", label: "Workspace", icon: (p) => <IconFolder {...p} /> },
];

export function SettingsPanel({
  open,
  initialTab = "appearance",
  onClose,
}: {
  open: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end" role="dialog" aria-modal="true" aria-label="Settings">
      <button className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} aria-label="Close settings" />
      <div className="relative flex h-full w-full max-w-[720px] animate-float-in flex-col border-l bg-[var(--panel-bg)] shadow-2xl">
        <header className="flex h-14 shrink-0 items-center gap-2.5 border-b px-4">
          <IconSettings size={16} className="text-[var(--accent)]" />
          <h2 className="text-[14px] font-semibold tracking-tight">Settings</h2>
          <span className="rounded-full bg-[var(--fg)]/6 px-1.5 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
            {countOptions()} options
          </span>
          <button className="icon-btn ml-auto" onClick={onClose} aria-label="Close settings">
            <IconX size={16} />
          </button>
        </header>

        <div className="flex min-h-0 flex-1">
          <nav className="w-[152px] shrink-0 border-r p-2" aria-label="Settings sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-[7px] text-[12px] font-medium transition-colors ${
                  tab === t.id
                    ? "bg-[var(--accent)]/10 text-[var(--accent)]"
                    : "text-[var(--fg-muted)] hover:bg-[var(--fg)]/5 hover:text-[var(--fg)]"
                }`}
                aria-current={tab === t.id}
              >
                {t.icon({ size: 13 })}
                {t.label}
              </button>
            ))}
            <div className="mt-2 border-t pt-2">
              <button
                onClick={() => {
                  if (!settings.confirmReset || confirm("Reset all settings to their defaults?")) {
                    useStore.getState().resetSettings();
                  }
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-[7px] text-[12px] font-medium text-[var(--fg-muted)] hover:bg-[var(--fg)]/5 hover:text-[var(--fg)]"
              >
                <IconTrash size={13} />
                Reset all
              </button>
            </div>
          </nav>

          <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {tab === "appearance" && <AppearanceTab />}
            {tab === "editor" && <EditorTab />}
            {tab === "preview" && <PreviewTab />}
            {tab === "ai" && <AiTab />}
            {tab === "workspace" && <WorkspaceTab onClose={onClose} />}
          </div>
        </div>

        <footer className="flex h-11 shrink-0 items-center gap-2 border-t px-4 text-[10.5px] text-[var(--fg-dim)]">
          <IconInfo size={11} />
          Settings are stored locally in your browser.
        </footer>
      </div>
    </div>
  );
}

function countOptions() {
  // 6 appearance + 15 editor + 6 preview + 10 Codepilot + 3 workspace
  return 40;
}

/* ─────────────────────────── primitives ─────────────────────────── */

function Row({
  label,
  hint,
  children,
  stacked,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  stacked?: boolean;
}) {
  return (
    <div className={`border-b border-dashed py-2.5 last:border-b-0 ${stacked ? "" : "flex items-start gap-4"}`}>
      <div className={stacked ? "mb-1.5" : "min-w-0 flex-1"}>
        <p className="text-[12.5px] font-medium leading-snug">{label}</p>
        {hint && <p className="mt-0.5 text-[10.5px] leading-snug text-[var(--fg-muted)]">{hint}</p>}
      </div>
      <div className={stacked ? "" : "shrink-0 pt-0.5"}>{children}</div>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors ${
        on ? "bg-[var(--accent)]" : "bg-[var(--fg)]/15"
      }`}
    >
      <span
        className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-transform ${
          on ? "translate-x-[19px]" : "translate-x-[3px]"
        }`}
      />
    </button>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string; icon?: React.ReactNode }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="flex rounded-lg border p-0.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          className={`flex items-center gap-1 rounded-md px-2 py-[3px] text-[11px] font-medium transition-colors ${
            value === o.id
              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
              : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Stepper({
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        className="h-6 w-6 rounded-md border text-[13px] leading-none text-[var(--fg-muted)] hover:bg-[var(--fg)]/5"
        onClick={() => onChange(clamp(value - step, min, max))}
        aria-label={`Decrease ${label}`}
      >
        −
      </button>
      <span className="w-11 text-center text-[11.5px] font-medium tabular-nums">
        {value}
        {suffix}
      </span>
      <button
        className="h-6 w-6 rounded-md border text-[13px] leading-none text-[var(--fg-muted)] hover:bg-[var(--fg)]/5"
        onClick={() => onChange(clamp(value + step, min, max))}
        aria-label={`Increase ${label}`}
      >
        +
      </button>
    </div>
  );
}

function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-1 mt-4 first:mt-0">
      <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--fg-dim)]">{children}</h3>
      {sub && <p className="mt-0.5 text-[10.5px] text-[var(--fg-muted)]">{sub}</p>}
    </div>
  );
}

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/* ─────────────────────────── tabs ─────────────────────────── */

function AppearanceTab() {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  return (
    <div>
      <SectionTitle>Theme</SectionTitle>
      <Row label="Color mode" hint="Auto follows your operating system setting.">
        <Segmented<ThemeMode>
          label="Color mode"
          value={settings.theme}
          onChange={(theme) => update({ theme })}
          options={[
            { id: "light", label: "Light", icon: <IconSun size={11} /> },
            { id: "dark", label: "Dark", icon: <IconMoon size={11} /> },
            { id: "auto", label: "Auto", icon: <IconAuto size={11} /> },
          ]}
        />
      </Row>
      <Row label="Accent color" hint="Used for buttons, focus rings and Codepilot." stacked>
        <div className="flex flex-wrap gap-1.5">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              onClick={() => update({ accent: a.id })}
              aria-label={a.label}
              aria-pressed={settings.accent === a.id}
              className={`group flex h-7 items-center gap-1.5 rounded-lg border px-2 text-[11px] font-medium transition-colors ${
                settings.accent === a.id ? "border-[var(--accent)] bg-[var(--accent)]/8" : "hover:bg-[var(--fg)]/5"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.light }} />
              <span className="dark:hidden">{a.label}</span>
              <span className="hidden dark:inline" style={{ color: a.dark }}>
                {a.label}
              </span>
            </button>
          ))}
        </div>
      </Row>
      <SectionTitle>Interface</SectionTitle>
      <Row label="Density" hint="Spacing of tabs, toolbars and lists.">
        <Segmented<Density>
          label="Density"
          value={settings.density}
          onChange={(density) => update({ density })}
          options={[
            { id: "compact", label: DENSITY_LABEL.compact },
            { id: "comfortable", label: DENSITY_LABEL.comfortable },
            { id: "roomy", label: DENSITY_LABEL.roomy },
          ]}
        />
      </Row>
      <Row label="UI scale" hint={`${settings.uiFontScale}% of the base interface size.`}>
        <input
          type="range"
          min={90}
          max={115}
          step={5}
          value={settings.uiFontScale}
          onChange={(e) => update({ uiFontScale: Number(e.target.value) })}
          className="w-40"
          aria-label="UI scale"
        />
      </Row>
      <Row label="Dotted canvas" hint="Show the dot grid behind the preview stage.">
        <Toggle on={settings.showGridDots} onChange={(v) => update({ showGridDots: v })} label="Dotted canvas" />
      </Row>
      <Row label="Reduce motion" hint="Disable animations and transitions.">
        <Toggle on={settings.reduceMotion} onChange={(v) => update({ reduceMotion: v })} label="Reduce motion" />
      </Row>
    </div>
  );
}

function EditorTab() {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const [preview, setPreview] = useState("");
  const sample = useMemo(
    () =>
      `// sample\nconst greet = (name) => {\n  const msg = \`Hello, \${name}\`;\n  console.log(msg);\n  return msg;\n};\n\ngreet("CodePad");`,
    []
  );
  useEffect(() => setPreview(sample), [sample]);

  return (
    <div>
      <SectionTitle>Typography</SectionTitle>
      <Row label="Font family">
        <select
          className="field w-[190px]"
          value={settings.fontFamily}
          onChange={(e) => update({ fontFamily: e.target.value })}
          aria-label="Editor font family"
        >
          {FONT_STACKS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Font size" hint={`${settings.fontSize}px`}>
        <Stepper label="font size" value={settings.fontSize} min={11} max={22} onChange={(fontSize) => update({ fontSize })} suffix="px" />
      </Row>
      <Row label="Line height" hint={settings.lineHeight.toFixed(2)}>
        <input
          type="range"
          min={1.2}
          max={2.1}
          step={0.05}
          value={settings.lineHeight}
          onChange={(e) => update({ lineHeight: Number(e.target.value) })}
          className="w-40"
          aria-label="Line height"
        />
      </Row>

      <div className="mt-3 overflow-hidden rounded-lg border bg-[var(--panel-2)]">
        <div className="flex items-center gap-1 border-b px-2 py-1 text-[9.5px] uppercase tracking-wider text-[var(--fg-dim)]">
          Live preview
        </div>
        <pre
          className="overflow-x-auto px-3 py-2 text-[var(--fg)]"
          style={{
            fontFamily: FONT_STACKS.find((f) => f.id === settings.fontFamily)?.stack,
            fontSize: settings.fontSize,
            lineHeight: settings.lineHeight,
          }}
        >
          {preview}
        </pre>
      </div>

      <SectionTitle>Behaviour</SectionTitle>
      <Row label="Line numbers">
        <Toggle on={settings.lineNumbers} onChange={(v) => update({ lineNumbers: v })} label="Line numbers" />
      </Row>
      <Row label="Highlight active line">
        <Toggle on={settings.activeLine} onChange={(v) => update({ activeLine: v })} label="Highlight active line" />
      </Row>
      <Row label="Word wrap">
        <Toggle on={settings.wordWrap} onChange={(v) => update({ wordWrap: v })} label="Word wrap" />
      </Row>
      <Row label="Autocomplete" hint="Suggestions while typing tags, selectors and identifiers.">
        <Toggle on={settings.autocomplete} onChange={(v) => update({ autocomplete: v })} label="Autocomplete" />
      </Row>
      <Row label="Auto-close brackets & tags">
        <Toggle on={settings.autoCloseBrackets} onChange={(v) => update({ autoCloseBrackets: v })} label="Auto-close brackets" />
      </Row>
      <Row label="Highlight matches" hint="Highlight other occurrences of the selected word.">
        <Toggle on={settings.highlightMatches} onChange={(v) => update({ highlightMatches: v })} label="Highlight matches" />
      </Row>
      <Row label="Tab inserts spaces">
        <Toggle on={settings.tabIndent} onChange={(v) => update({ tabIndent: v })} label="Tab inserts spaces" />
      </Row>
      <Row label="Tab size">
        <select
          className="field w-[90px]"
          value={settings.tabSize}
          onChange={(e) => update({ tabSize: Number(e.target.value), indentSize: Number(e.target.value) })}
          aria-label="Tab size"
        >
          {[2, 4, 8].map((n) => (
            <option key={n} value={n}>
              {n} spaces
            </option>
          ))}
        </select>
      </Row>
      <Row label="Cursor style">
        <Segmented<CursorStyle>
          label="Cursor style"
          value={settings.cursorStyle}
          onChange={(cursorStyle) => update({ cursorStyle })}
          options={[
            { id: "line", label: "Line" },
            { id: "block", label: "Block" },
            { id: "underline", label: "Under" },
          ]}
        />
      </Row>
      <Row label="Cursor blink">
        <Toggle on={settings.cursorBlink} onChange={(v) => update({ cursorBlink: v })} label="Cursor blink" />
      </Row>

      <SectionTitle>Layout</SectionTitle>
      <Row label="Workspace layout" stacked>
        <select
          className="field"
          value={settings.layout}
          onChange={(e) => update({ layout: e.target.value as LayoutMode })}
          aria-label="Workspace layout"
        >
          {(Object.keys(LAYOUT_LABEL) as LayoutMode[]).map((k) => (
            <option key={k} value={k}>
              {LAYOUT_LABEL[k]}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Pane order" hint="Order the editor tabs appear in.">
        <select
          className="field w-[190px]"
          value={settings.panelOrder}
          onChange={(e) => update({ panelOrder: e.target.value as PanelOrder })}
          aria-label="Pane order"
        >
          <option value="html-css-js">HTML → CSS → JS</option>
          <option value="js-css-html">JS → CSS → HTML</option>
          <option value="edit-first">Active pane first</option>
        </select>
      </Row>
    </div>
  );
}

function PreviewTab() {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  return (
    <div>
      <SectionTitle>Rendering</SectionTitle>
      <Row label="Live refresh" hint="Rebuild the preview as you type.">
        <Toggle on={settings.autoRefresh} onChange={(v) => update({ autoRefresh: v })} label="Live refresh" />
      </Row>
      <Row label="Refresh delay" hint={`${settings.refreshDelay}ms debounce`}>
        <input
          type="range"
          min={0}
          max={1500}
          step={50}
          value={settings.refreshDelay}
          onChange={(e) => update({ refreshDelay: Number(e.target.value) })}
          className="w-40"
          aria-label="Refresh delay"
          disabled={!settings.autoRefresh}
        />
      </Row>
      <Row label="Default device" stacked>
        <Segmented
          label="Default device"
          value={settings.previewDevice}
          onChange={(previewDevice) => update({ previewDevice: previewDevice as never })}
          options={[
            { id: "desktop", label: "Desktop" },
            { id: "laptop", label: "Laptop" },
            { id: "tablet", label: "Tablet" },
            { id: "phone", label: "Phone" },
          ]}
        />
      </Row>
      <Row label="Default zoom" hint={`${settings.previewScale}%`}>
        <input
          type="range"
          min={50}
          max={150}
          step={5}
          value={settings.previewScale}
          onChange={(e) => update({ previewScale: Number(e.target.value) })}
          className="w-40"
          aria-label="Preview zoom"
        />
      </Row>
      <Row label="Stage backdrop">
        <Segmented
          label="Stage backdrop"
          value={settings.previewBackdrop}
          onChange={(previewBackdrop) => update({ previewBackdrop: previewBackdrop as never })}
          options={[
            { id: "dots", label: "Dots" },
            { id: "stage", label: "Stage" },
            { id: "plain", label: "Plain" },
          ]}
        />
      </Row>
      <SectionTitle>Console</SectionTitle>
      <Row label="Enable console panel" hint="Capture console.log, warnings and runtime errors.">
        <Toggle on={settings.showConsole} onChange={(v) => update({ showConsole: v })} label="Enable console" />
      </Row>
      <div className="mt-3 rounded-lg border border-dashed p-2.5 text-[10.5px] leading-relaxed text-[var(--fg-muted)]">
        <p className="mb-1 flex items-center gap-1 font-medium text-[var(--fg)]">
          <IconTerminal size={11} /> Sandboxed by design
        </p>
        The preview runs in an isolated iframe without same-origin access. External scripts and CDNs work, but
        <code className="mx-1 rounded bg-[var(--fg)]/8 px-1">localStorage</code>
        of the editor is never exposed to your demo.
      </div>
    </div>
  );
}

function AiTab() {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const apiKey = useStore((s) => s.apiKey);
  const setApiKey = useStore((s) => s.setApiKey);
  const [draft, setDraft] = useState(apiKey);
  const [reveal, setReveal] = useState(false);
  const [status, setStatus] = useState<"idle" | "checking" | "ok" | "bad">("idle");
  const [statusMsg, setStatusMsg] = useState("");
  const [serverKey, setServerKey] = useState<boolean | null>(null);

  useEffect(() => {
    setDraft(apiKey);
  }, [apiKey]);

  useEffect(() => {
    fetch("/api/ai/chat")
      .then((r) => r.json())
      .then((j) => setServerKey(Boolean(j?.serverKey)))
      .catch(() => setServerKey(null));
  }, []);

  const test = async () => {
    setStatus("checking");
    setStatusMsg("");
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "content-type": "application/json", ...(apiKey ? { "x-groq-key": apiKey } : {}) },
        body: JSON.stringify({
          model: settings.model,
          messages: [{ role: "user", content: "Reply with the single word: ready" }],
          max_tokens: 16,
          stream: false,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus("bad");
        setStatusMsg(json?.error?.message ?? "Connection failed");
      } else {
        setStatus("ok");
        setStatusMsg("Connected — " + getModel(settings.model).name + " responded.");
      }
    } catch {
      setStatus("bad");
      setStatusMsg("Could not reach the proxy route.");
    }
  };

  return (
    <div>
      <SectionTitle sub="Bring your own key from console.groq.com/keys — it never leaves your browser except to reach Groq through this app's proxy.">
        Groq Console API
      </SectionTitle>

      <div className="mb-3 rounded-xl border bg-[var(--panel-2)] p-3">
        <label htmlFor="groq-key" className="mb-1 flex items-center gap-1.5 text-[11.5px] font-medium">
          <IconKey size={12} className="text-[var(--accent)]" />
          API key
          {serverKey && (
            <span className="ml-1 rounded-full bg-[var(--accent)]/12 px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--accent)]">
              server key detected
            </span>
          )}
        </label>
        <div className="flex gap-1.5">
          <input
            id="groq-key"
            type={reveal ? "text" : "password"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => draft !== apiKey && setApiKey(draft.trim())}
            placeholder="gsk_…"
            className="field font-mono text-[11.5px]"
            autoComplete="off"
            spellCheck={false}
          />
          <button className="btn h-[34px] px-2 text-[10.5px]" onClick={() => setReveal((v) => !v)} type="button">
            {reveal ? "Hide" : "Show"}
          </button>
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <button
            className="btn btn-primary h-7 gap-1 px-2 text-[11px]"
            onClick={() => {
              setApiKey(draft.trim());
              void test();
            }}
            disabled={status === "checking" || (!draft.trim() && !serverKey)}
          >
            {status === "checking" ? "Testing…" : "Save & test"}
          </button>
          {apiKey && (
            <button
              className="btn h-7 px-2 text-[11px]"
              onClick={() => {
                setApiKey("");
                setDraft("");
                setStatus("idle");
                setStatusMsg("");
              }}
            >
              Remove
            </button>
          )}
          <a
            href="https://console.groq.com/keys"
            target="_blank"
            rel="noreferrer"
            className="ml-auto flex items-center gap-1 text-[10.5px] font-medium text-[var(--accent)] hover:underline"
          >
            Get a key <IconExternal size={10} />
          </a>
        </div>
        {status !== "idle" && status !== "checking" && (
          <p
            className={`mt-2 flex items-start gap-1 text-[10.5px] ${
              status === "ok" ? "text-[var(--accent)]" : "text-rose-500"
            }`}
          >
            {status === "ok" ? <IconCheck size={11} className="mt-px" /> : <IconAlert size={11} className="mt-px" />}
            {statusMsg}
          </p>
        )}
      </div>

      <SectionTitle sub="These are the models exposed by your Groq Console account.">Models</SectionTitle>
      <div className="space-y-1">
        {CHAT_MODELS.map((m) => (
          <button
            key={m.id}
            onClick={() => update({ model: m.id })}
            className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
              settings.model === m.id
                ? "border-[var(--accent)]/50 bg-[var(--accent)]/7"
                : "border-[var(--border)] hover:bg-[var(--fg)]/4"
            }`}
            aria-pressed={settings.model === m.id}
          >
            <span
              className={`mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                settings.model === m.id ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--border-strong)]"
              }`}
            >
              {settings.model === m.id && <IconCheck size={8} className="text-[var(--accent-fg)]" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1">
                <span className="text-[12px] font-semibold">{m.name}</span>
                {m.badge && (
                  <span className="rounded bg-[var(--fg)]/8 px-1 py-px text-[8.5px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                    {m.badge}
                  </span>
                )}
              </span>
              <span className="mt-0.5 block text-[10.5px] text-[var(--fg-muted)]">{m.tagline}</span>
              <span className="mt-0.5 block font-mono text-[9.5px] text-[var(--fg-dim)]">{m.id}</span>
            </span>
            <span className="shrink-0 text-right text-[9.5px] leading-tight text-[var(--fg-dim)]">
              {m.speed}
              <br />
              {m.context} ctx
            </span>
          </button>
        ))}
      </div>

      <SectionTitle>Generation</SectionTitle>
      <Row label="Temperature" hint={`${settings.temperature.toFixed(2)} — lower is more deterministic`}>
        <input
          type="range"
          min={0}
          max={1.5}
          step={0.05}
          value={settings.temperature}
          onChange={(e) => update({ temperature: Number(e.target.value) })}
          className="w-40"
          aria-label="Temperature"
        />
      </Row>
      <Row label="Top P" hint={settings.topP.toFixed(2)}>
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={settings.topP}
          onChange={(e) => update({ topP: Number(e.target.value) })}
          className="w-40"
          aria-label="Top P"
        />
      </Row>
      <Row label="Max tokens" hint={`${settings.maxTokens}`}>
        <Stepper
          label="max tokens"
          value={settings.maxTokens}
          min={512}
          max={16384}
          step={512}
          onChange={(maxTokens) => update({ maxTokens })}
        />
      </Row>
      <Row label="Auto-apply edits" hint="Apply code edits from Codepilot without asking.">
        <Toggle on={settings.autoApply} onChange={(v) => update({ autoApply: v })} label="Auto-apply edits" />
      </Row>
      <Row label="Send full file context" hint="Attach all three files to every message.">
        <Toggle on={settings.includeContext} onChange={(v) => update({ includeContext: v })} label="Send file context" />
      </Row>
      <Row label="Assistant tone">
        <Segmented
          label="Assistant tone"
          value={settings.tone}
          onChange={(tone) => update({ tone: tone as never })}
          options={[
            { id: "concise", label: "Terse" },
            { id: "balanced", label: "Balanced" },
            { id: "teacher", label: "Mentor" },
          ]}
        />
      </Row>
      <SectionTitle sub="Trace Mode shows the reference solution faintly behind your own code.">Trace Mode</SectionTitle>
      <Row label="Ghost text opacity" hint={`${Math.round(settings.ghostOpacity * 100)}%`}>
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={settings.ghostOpacity}
          onChange={(e) => update({ ghostOpacity: Number(e.target.value) })}
          className="w-40"
          aria-label="Ghost text opacity"
        />
      </Row>
      <Row label="Flag mismatched lines" hint="Tint reference lines missing from your code.">
        <Toggle on={settings.ghostShowDiff} onChange={(v) => update({ ghostShowDiff: v })} label="Flag mismatched lines" />
      </Row>
      <SectionTitle sub="Dictate prompts with Groq's Whisper models.">Speech</SectionTitle>
      <Row label="Whisper model">
        <select
          className="field w-[190px]"
          value={settings.whisperModel}
          onChange={(e) => update({ whisperModel: e.target.value })}
          aria-label="Whisper model"
        >
          {SPEECH_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </Row>
    </div>
  );
}

function WorkspaceTab({ onClose }: { onClose: () => void }) {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const projects = useStore((s) => s.projects);
  const openProject = useStore((s) => s.openProject);
  const deleteProject = useStore((s) => s.deleteProject);
  const projectName = useStore((s) => s.projectName);
  const setProjectName = useStore((s) => s.setProjectName);

  return (
    <div>
      <SectionTitle>Current pad</SectionTitle>
      <Row label="Pad name">
        <input
          className="field w-[190px]"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          aria-label="Pad name"
        />
      </Row>
      <Row label="Autosave" hint="Persist files, settings and chat to this browser.">
        <Toggle on={settings.autosave} onChange={(v) => update({ autosave: v })} label="Autosave" />
      </Row>
      <Row label="Confirm destructive actions" hint="Ask before resetting or clearing.">
        <Toggle on={settings.confirmReset} onChange={(v) => update({ confirmReset: v })} label="Confirm resets" />
      </Row>
      <Row label="Show Codepilot at startup">
        <Toggle on={settings.sidebarOpen} onChange={(v) => update({ sidebarOpen: v })} label="Show Codepilot" />
      </Row>

      <SectionTitle sub={`${projects.length} saved locally`}>Saved pads</SectionTitle>
      {projects.length === 0 ? (
        <p className="rounded-lg border border-dashed p-3 text-center text-[11px] text-[var(--fg-muted)]">
          No saved pads yet — use <strong>Save</strong> in the header.
        </p>
      ) : (
        <div className="space-y-1">
          {projects.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors hover:bg-[var(--fg)]/4"
            >
              <IconFolder size={12} className="shrink-0 text-[var(--fg-muted)]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11.5px] font-medium">{p.name}</p>
                <p className="text-[9.5px] text-[var(--fg-dim)]">{new Date(p.updatedAt).toLocaleString()}</p>
              </div>
              <button
                className="btn h-6 px-2 text-[10.5px]"
                onClick={() => {
                  openProject(p.id);
                  onClose();
                }}
              >
                Open
              </button>
              <button
                className="icon-btn h-6 w-6"
                onClick={() => deleteProject(p.id)}
                aria-label={`Delete ${p.name}`}
              >
                <IconTrash size={11} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
