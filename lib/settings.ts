export type ThemeMode = "light" | "dark" | "auto";
export type LayoutMode = "split" | "vertical" | "editor" | "preview";
export type PanelOrder = "html-css-js" | "js-css-html" | "edit-first";
export type CursorStyle = "line" | "block" | "underline" | "bar";
export type Density = "compact" | "comfortable" | "roomy";
export type DeviceKind = "desktop" | "laptop" | "tablet" | "phone";
export type AiTone = "concise" | "balanced" | "teacher";

export type Settings = {
  /* ── Appearance ───────────────────────────── */
  theme: ThemeMode;
  accent: string;
  density: Density;
  reduceMotion: boolean;
  showGridDots: boolean;
  uiFontScale: number;
  /* ── Editor ───────────────────────────────── */
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
  tabSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  activeLine: boolean;
  autocomplete: boolean;
  autoCloseBrackets: boolean;
  cursorStyle: CursorStyle;
  cursorBlink: boolean;
  highlightMatches: boolean;
  layout: LayoutMode;
  panelOrder: PanelOrder;
  /* ── Preview ──────────────────────────────── */
  autoRefresh: boolean;
  refreshDelay: number;
  previewDevice: DeviceKind;
  previewScale: number;
  previewBackdrop: "dots" | "plain" | "stage";
  showConsole: boolean;
  /* ── Codepilot (AI) ───────────────────────── */
  model: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  streaming: boolean;
  autoApply: boolean;
  includeContext: boolean;
  tone: AiTone;
  ghostOpacity: number;
  ghostShowDiff: boolean;
  whisperModel: string;
  /* ── Workspace ────────────────────────────── */
  autosave: boolean;
  tabIndent: boolean;
  indentSize: number;
  confirmReset: boolean;
  sidebarOpen: boolean;
};

export const ACCENTS: { id: string; label: string; light: string; dark: string }[] = [
  { id: "emerald", label: "Emerald", light: "#059669", dark: "#34d399" },
  { id: "violet", label: "Violet", light: "#7c3aed", dark: "#a78bfa" },
  { id: "blue", label: "Blue", light: "#2563eb", dark: "#60a5fa" },
  { id: "amber", label: "Amber", light: "#d97706", dark: "#fbbf24" },
  { id: "rose", label: "Rose", light: "#e11d48", dark: "#fb7185" },
  { id: "cyan", label: "Cyan", light: "#0891b2", dark: "#22d3ee" },
  { id: "slate", label: "Graphite", light: "#3f3f46", dark: "#a1a1aa" },
];

export const FONT_STACKS: { id: string; label: string; stack: string }[] = [
  { id: "jetbrains", label: "JetBrains Mono", stack: "'JetBrains Mono', ui-monospace, monospace" },
  { id: "ibm", label: "IBM Plex Mono", stack: "'IBM Plex Mono', ui-monospace, monospace" },
  { id: "fira", label: "Fira Code", stack: "'Fira Code', ui-monospace, monospace" },
  { id: "source", label: "Source Code Pro", stack: "'Source Code Pro', ui-monospace, monospace" },
  { id: "system", label: "System Mono", stack: "ui-monospace, SFMono-Regular, Menlo, monospace" },
];

export const MODEL_IDS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile",
] as const;

export const DEFAULT_SETTINGS: Settings = {
  theme: "auto",
  accent: "emerald",
  density: "comfortable",
  reduceMotion: false,
  showGridDots: true,
  uiFontScale: 100,

  fontSize: 13,
  lineHeight: 1.65,
  fontFamily: "jetbrains",
  tabSize: 2,
  wordWrap: true,
  lineNumbers: true,
  activeLine: true,
  autocomplete: true,
  autoCloseBrackets: true,
  cursorStyle: "line",
  cursorBlink: true,
  highlightMatches: true,
  layout: "split",
  panelOrder: "html-css-js",

  autoRefresh: true,
  refreshDelay: 350,
  previewDevice: "desktop",
  previewScale: 100,
  previewBackdrop: "dots",
  showConsole: true,

  model: "openai/gpt-oss-120b",
  temperature: 0.35,
  topP: 1,
  maxTokens: 4096,
  streaming: true,
  autoApply: false,
  includeContext: true,
  tone: "balanced",
  ghostOpacity: 0.5,
  ghostShowDiff: true,
  whisperModel: "whisper-large-v3-turbo",

  autosave: true,
  tabIndent: true,
  indentSize: 2,
  confirmReset: true,
  sidebarOpen: true,
};

export type SettingGroup = "appearance" | "editor" | "preview" | "ai" | "workspace";

export const DENSITY_LABEL: Record<Density, string> = {
  compact: "Compact",
  comfortable: "Comfortable",
  roomy: "Roomy",
};

export const LAYOUT_LABEL: Record<LayoutMode, string> = {
  split: "Split — code | preview",
  vertical: "Stacked — code above preview",
  editor: "Editor only",
  preview: "Preview only",
};

export function accentValues(id: string, dark: boolean) {
  const a = ACCENTS.find((x) => x.id === id) ?? ACCENTS[0];
  return dark ? a.dark : a.light;
}
