import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { DEFAULT_SETTINGS, type Settings } from "./settings";

export type PaneKind = "html" | "css" | "js";
export type Files = Record<PaneKind, string>;

export const STARTER_FILES: Files = {
  html: `<div class="card">
  <span class="pill">CodePad</span>
  <h1>Hello, builder.</h1>
  <p>
    Edit the HTML, CSS and JS panes — the preview updates instantly.
    Select some code and press <kbd>⌘/Ctrl</kbd> + <kbd>K</kbd> to ask Codepilot.
  </p>
  <button class="btn" id="spark">Spark something ✨</button>
  <p class="meta">Clicks: <strong id="count">0</strong></p>
</div>
`,
  css: `:root {
  --bg: #0b1220;
  --fg: #e7eefc;
  --accent: #34d399;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: "Inter", system-ui, sans-serif;
  background:
    radial-gradient(900px 500px at 12% -10%, #1d3a5f 0%, transparent 60%),
    radial-gradient(700px 500px at 90% 110%, #0f5132 0%, transparent 60%),
    var(--bg);
  color: var(--fg);
  padding: 32px;
}

.card {
  max-width: 460px;
  padding: 40px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(18px);
  box-shadow: 0 30px 70px -30px rgba(0, 0, 0, 0.8);
}

.pill {
  display: inline-block;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--accent);
  border: 1px solid color-mix(in oklab, var(--accent) 40%, transparent);
  padding: 4px 10px;
  border-radius: 99px;
}

h1 {
  font-size: 34px;
  letter-spacing: -0.03em;
  margin: 18px 0 10px;
  line-height: 1.1;
}

p { color: #a8b6cd; line-height: 1.65; font-size: 15px; }

kbd {
  font: inherit;
  font-size: 12px;
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 5px;
  padding: 1px 6px;
}

.btn {
  margin-top: 22px;
  font: inherit;
  font-weight: 600;
  font-size: 14px;
  color: #04211a;
  background: linear-gradient(180deg, #6ee7bb, var(--accent));
  border: 0;
  padding: 12px 20px;
  border-radius: 11px;
  cursor: pointer;
  transition: transform .15s ease, box-shadow .2s ease;
  box-shadow: 0 10px 26px -8px rgba(52, 211, 153, 0.7);
}
.btn:hover { transform: translateY(-2px); }
.btn:active { transform: translateY(0) scale(.98); }

.meta { font-size: 13px; margin-top: 18px; color: #7d8ba3; }
.meta strong { color: var(--accent); }
`,
  js: `let count = 0;
const out = document.getElementById("count");
const btn = document.getElementById("spark");

btn.addEventListener("click", () => {
  count += 1;
  out.textContent = count;
  document.body.animate(
    [{ filter: "brightness(1.25)" }, { filter: "brightness(1)" }],
    { duration: 340, easing: "ease-out" }
  );
});

console.log("CodePad ready — happy hacking!");
`,
};

export type SavedProject = {
  id: string;
  name: string;
  files: Files;
  updatedAt: number;
};

export type ChatRole = "user" | "assistant" | "system";
export type Attachment = { id: string; name: string; type: string; dataUrl?: string; text?: string };

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: number;
  attachments?: Attachment[];
  contextLabel?: string;
  applied?: boolean;
  pendingFiles?: Partial<Files>;
  plan?: { edits: { file: PaneKind; find: string; replace: string; note?: string }[]; summary?: string };
  model?: string;
  error?: boolean;
};

export type ConsoleEntry = {
  id: string;
  level: "log" | "warn" | "error" | "info";
  args: string[];
  at: number;
};

export type TraceState = {
  active: boolean;
  prompt: string;
  reference: Files | null;
  loading: boolean;
  error: string | null;
};

type Store = {
  files: Files;
  projectName: string;
  settings: Settings;
  projects: SavedProject[];
  messages: ChatMessage[];
  console: ConsoleEntry[];
  trace: TraceState;
  activePane: PaneKind;
  apiKey: string;
  hydrated: boolean;

  setFiles: (patch: Partial<Files>) => void;
  setFile: (pane: PaneKind, value: string) => void;
  setProjectName: (n: string) => void;
  resetAll: () => void;
  loadFiles: (files: Files, name?: string) => void;

  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
  setApiKey: (k: string) => void;
  setHydrated: () => void;

  addMessage: (m: ChatMessage) => void;
  updateMessage: (id: string, patch: Partial<ChatMessage>) => void;
  removeMessage: (id: string) => void;
  clearMessages: () => void;

  pushConsole: (e: ConsoleEntry) => void;
  clearConsole: () => void;

  startTrace: (prompt: string) => void;
  setTraceReference: (ref: Files) => void;
  setTraceLoading: (v: boolean) => void;
  setTraceError: (e: string | null) => void;
  exitTrace: () => void;
  toggleTrace: () => void;

  setActivePane: (p: PaneKind) => void;

  saveProject: () => SavedProject;
  deleteProject: (id: string) => void;
  openProject: (id: string) => void;
};

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      files: { ...STARTER_FILES },
      projectName: "Untitled pad",
      settings: { ...DEFAULT_SETTINGS },
      projects: [],
      messages: [],
      console: [],
      trace: { active: false, prompt: "", reference: null, loading: false, error: null },
      activePane: "html",
      apiKey: "",
      hydrated: false,

      setFiles: (patch) => set((s) => ({ files: { ...s.files, ...patch } })),
      setFile: (pane, value) => set((s) => ({ files: { ...s.files, [pane]: value } })),
      setProjectName: (n) => set({ projectName: n }),
      resetAll: () =>
        set({ files: { ...STARTER_FILES }, projectName: "Untitled pad", console: [] }),
      loadFiles: (files, name) =>
        set({ files: { ...files }, projectName: name ?? get().projectName, console: [] }),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetSettings: () => set({ settings: { ...DEFAULT_SETTINGS } }),
      setApiKey: (k) => set({ apiKey: k }),
      setHydrated: () => set({ hydrated: true }),

      addMessage: (m) => set((s) => ({ messages: [...s.messages, m] })),
      updateMessage: (id, patch) =>
        set((s) => ({
          messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        })),
      removeMessage: (id) => set((s) => ({ messages: s.messages.filter((m) => m.id !== id) })),
      clearMessages: () => set({ messages: [] }),

      pushConsole: (e) =>
        set((s) => ({ console: [...s.console.slice(-199), e] })),
      clearConsole: () => set({ console: [] }),

      startTrace: (prompt) =>
        set({
          trace: { active: true, prompt, reference: null, loading: true, error: null },
        }),
      setTraceReference: (ref) =>
        set((s) => ({ trace: { ...s.trace, reference: ref, loading: false, error: null } })),
      setTraceLoading: (v) => set((s) => ({ trace: { ...s.trace, loading: v } })),
      setTraceError: (e) => set((s) => ({ trace: { ...s.trace, loading: false, error: e } })),
      exitTrace: () =>
        set({ trace: { active: false, prompt: "", reference: null, loading: false, error: null } }),
      toggleTrace: () => set((s) => ({ trace: { ...s.trace, active: !s.trace.active } })),

      setActivePane: (p) => set({ activePane: p }),

      saveProject: () => {
        const s = get();
        const project: SavedProject = {
          id: uid(),
          name: s.projectName || "Untitled pad",
          files: { ...s.files },
          updatedAt: Date.now(),
        };
        set({ projects: [project, ...s.projects].slice(0, 50) });
        return project;
      },
      deleteProject: (id) =>
        set((s) => ({ projects: s.projects.filter((p) => p.id !== id) })),
      openProject: (id) => {
        const p = get().projects.find((x) => x.id === id);
        if (p) set({ files: { ...p.files }, projectName: p.name, console: [] });
      },
    }),
    {
      name: "codepad-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        files: s.files,
        projectName: s.projectName,
        settings: s.settings,
        projects: s.projects,
        apiKey: s.apiKey,
        messages: s.messages.slice(-40),
        trace: s.trace.reference ? s.trace : { active: false, prompt: "", reference: null, loading: false, error: null },
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated?.();
      },
      skipHydration: false,
    }
  )
);

export { uid };
