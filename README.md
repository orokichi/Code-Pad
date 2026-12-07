# CodePad

An open-source, CodePen-style playground for **HTML, CSS and JavaScript** — with **Codepilot**, an AI pair-programmer, and **Trace Mode**, a beginner-friendly way to learn by tracing a reference solution.

Everything runs in the browser: instant preview, publishable links, 40 customization settings, and light / dark / auto themes. No account, no database.

![routes](https://img.shields.io/badge/routes-/__%20%C2%B7%20/editor%20%C2%B7%20/p%2F%5Bslug%5D-10b981)

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
```

Optional — run the smoke probe against a running server:

```bash
npm run probe      # node scripts/probe.mjs http://localhost:3000
```

### Connecting Groq

Codepilot talks to [Groq Console](https://console.groq.com/keys). Two ways to authenticate:

1. **Per browser (default).** Open **Settings → Codepilot**, paste a key from `console.groq.com/keys`. It is stored in `localStorage` and sent to Groq only through this app's proxy route.
2. **Per deployment.** Set `GROQ_API_KEY` in the environment (see `.env.example`) and everyone who opens the app gets a working Codepilot without a key of their own. A user-supplied key always takes precedence.

```bash
# .env.local
GROQ_API_KEY=gsk_...
```

> The proxy routes (`/api/ai/chat`, `/api/ai/transcribe`) never echo your key back, refuse unknown model ids, and clamp sampling parameters before forwarding upstream.

### Deploying to Vercel

```bash
npx vercel        # or import the repo at vercel.com/new
```

Framework preset: **Next.js** — no build configuration needed. Add `GROQ_API_KEY` under *Project → Settings → Environment Variables* if you want a server-side key.

---

## What's inside

### Editor

Three panes — `index.html`, `style.css`, `script.js` — powered by CodeMirror 6 with a hand-tuned highlighter for both themes.

- Real HTML / CSS / JS parsing: autocomplete, bracket & tag closing, tag matching
- Active-line highlighting, selection matching, search (`⌘F`), undo/redo
- Formatting (a dependency-free pretty printer) from the tab bar
- Cursor status bar: line, column, selection size
- Drag the divider to resize; `⌘B` toggles the sidebar

### Preview

- Sandboxed `iframe` (no same-origin access) with a console bridge
- `console.log/warn/error`, uncaught errors and unhandled rejections stream into the built-in console panel
- Device frames: Desktop, Laptop, Tablet, Phone — plus 50–150 % zoom
- Three stage backdrops (dots / stage / plain) and a debounced live refresh you can tune or switch off

### Codepilot (AI pair programmer)

A left-hand sidebar, opened with `⌘B`.

- **Ask about code.** Select a snippet, press `⌘K` (or the floating *Ask Codepilot* chip) and it becomes the focus of the prompt. All three files are attached as context unless you turn that off.
- **Streaming replies** with Markdown rendering and syntax-highlighted code blocks.
- **Auto-edit.** Codepilot answers with a `codepad-edit` JSON block describing surgical `find`/`replace` edits. A *Apply changes* button applies them, or enable **Auto-apply** and edits land as they stream. Edits are applied with an exact match first, then a whitespace-tolerant fuzzy pass, and failures are reported rather than silently dropped.
- **Modes:** chat, explain, edit (review). **Tone:** terse, balanced, or mentor.
- **Dictation.** Record a prompt with the microphone; it is transcribed by Groq Whisper (`whisper-large-v3` or `whisper-large-v3-turbo`).

### Trace Mode

For learners.

1. Describe what you want to build (or pick an idea).
2. Codepilot generates a clean **reference solution** — HTML, CSS, JS plus a short step plan — which appears in the left sidebar.
3. The reference is also drawn as **ghost text behind your own code** in the editor.
4. A match meter scores your version against the reference line by line, flagging what is still missing.
5. Toggle **Ghost** off when you want to try from memory; press **Load reference** if you want to start from it.

### Publish

The whole pad compresses into the URL (`/p/[slug]`, LZ-string). The published view is a full-screen sandbox with *View source*, *.html download* and *Remix* — no storage, no expiry.

---

## Settings (40 options)

| Section | Options |
| --- | --- |
| **Appearance** | color mode (light / dark / auto), 7 accent colors, density, UI scale, dotted canvas, reduce motion |
| **Editor** | font family (5 monospace stacks), font size, line height, line numbers, active line, word wrap, autocomplete, auto-close brackets, highlight matches, tab-inserts-spaces, tab size, cursor style, cursor blink, workspace layout, pane order |
| **Preview** | live refresh, refresh delay, default device, default zoom, stage backdrop, console panel |
| **Codepilot** | API key + test, 4 chat models, temperature, top-P, max tokens, auto-apply, send-context, tone, ghost opacity, flag mismatched lines, Whisper model |
| **Workspace** | pad name, autosave, confirm resets, sidebar at startup, saved pads |

Every setting is persisted locally and applied immediately — no apply button.

### Theme

`light`, `dark`, and `auto` (follows `prefers-color-scheme`, updating live). The initial theme is applied by a tiny inline script before first paint, so there is no flash of the wrong theme.

---

## Groq models

The model picker mirrors the Groq Console. Display names follow the console's humanised style (`GPT OSS 120B`, not `gpt-oss-120b`); the raw id is shown underneath.

| Model | Id | Speed | Context | Use |
| --- | --- | --- | --- | --- |
| **GPT OSS 120B** | `openai/gpt-oss-120b` | ~500 T/s | 131,072 | High-performance reasoning |
| **GPT OSS 20B** | `openai/gpt-oss-20b` | ~1,000 T/s | 131,072 | Ultra-fast, low-cost |
| **Llama 3.1 8B** | `llama-3.1-8b-instant` | ~560 T/s | 131,072 | Speed-focused (Enterprise) |
| **Llama 3.3 70B** | `llama-3.3-70b-versatile` | ~280 T/s | 131,072 | Versatile chat + tool use (Enterprise) |
| **Whisper Large V3** | `whisper-large-v3` | — | — | High-accuracy speech recognition (≤100 MB) |
| **Whisper Large V3 Turbo** | `whisper-large-v3-turbo` | — | — | Fast, low-cost speech recognition (≤100 MB) |

---

## Project layout

```
app/
  page.tsx                 landing page
  editor/page.tsx          the workspace
  p/[slug]/page.tsx        published pad (decoded from the URL)
  api/ai/chat/route.ts     Groq chat proxy (streaming SSE)
  api/ai/transcribe/route.ts  Groq Whisper proxy
  globals.css              design tokens, light/dark themes, CodeMirror styling
components/
  workspace.tsx            resizable shell, hotkeys, layout modes
  header.tsx               brand, pad name, save / export / share
  editor/                  CodeMirror wrapper, pane, reference viewer
  preview/                 sandboxed iframe + console
  codepilot/               chat sidebar
  trace/                   Trace Mode
  settings/                the settings panel
  icons.tsx                hand-authored SVG icon set + logo
lib/
  store.ts                 zustand store (files, settings, chat, trace) with persistence
  ai.ts                    prompts, streaming client, edit-plan parsing & application
  models.ts                Groq model catalog
  settings.ts              settings schema + defaults
  preview.ts               preview document builder + console shim
  share.ts                 URL compression for publishing
  markdown.ts              tiny safe Markdown renderer
scripts/probe.mjs          headless route/API smoke test
```

### Design notes

- **No AI-generated images.** The logo and every icon are hand-authored SVG geometry in `components/icons.tsx` and `app/icon.svg`, drawn on a 24×24 / 32×32 grid and tinted with `currentColor`.
- **No CSS framework dependency beyond Tailwind's reset + tokens.** Component styling is deliberate utility classes over a small set of CSS custom properties (`--panel-bg`, `--border`, `--accent`, …) that flip between themes.
- **Model output is untrusted.** Markdown is escaped before rendering, edits only ever touch the three in-memory files, and the preview runs in a sandboxed iframe.

---

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `⌘/Ctrl K` | Ask Codepilot about the selection |
| `⌘/Ctrl ↩` | Send a message |
| `⌘/Ctrl S` | Save the pad locally |
| `⌘/Ctrl B` | Toggle the Codepilot sidebar |
| `⌘/Ctrl ,` | Open settings |
| `⌘/Ctrl F` | Search the active pane |
| `Esc` | Close a panel / exit Trace Mode |

## License

MIT — see [LICENSE](LICENSE).

CodePad is an independent project, not affiliated with CodePen or Groq.
