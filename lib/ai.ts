import type { Files, PaneKind } from "./store";

export type AskMode = "chat" | "edit" | "explain" | "trace" | "review";
export type Msg = { role: "system" | "user" | "assistant"; content: string };

/* ─────────────────────────── System prompts ─────────────────────────── */

const BASE = `You are Codepilot, the AI pair-programmer built into CodePad, a browser HTML/CSS/JS playground.
The user is editing three virtual files: index.html, style.css and script.js. There is no build step, no bundler, no npm — only browser-native HTML, CSS and modern JavaScript. You may use CDN <script src> or <link> tags for libraries when useful.

Rules:
- Be concrete and correct. Never invent CSS properties or JS APIs.
- Prefer small, focused edits over rewrites.
- Write accessible markup (labels, alt text, focus styles, semantic elements).
- Keep the user's existing naming, structure and code style where possible.
- Reply in the same language the user writes in (Japanese in → Japanese out).`;

const TONE_HINT: Record<string, string> = {
  concise: "Be extremely terse: fewer than 80 words of prose unless code is requested.",
  balanced: "Be friendly and clear: short explanation, then the fix.",
  teacher: "Be a patient mentor: explain why, name the concept, and suggest the next small step to practice.",
};

export function systemPrompt(mode: AskMode, tone = "balanced"): string {
  const extra: Record<AskMode, string> = {
    chat: `You answer questions about the user's code, the browser, and web design.
When you propose code changes, ALWAYS finish with a fenced block tagged \`codepad-edit\` containing strict JSON:
\`\`\`codepad-edit
{"edits":[{"file":"html|css|js","find":"exact snippet or empty string","replace":"new code","note":"why"}],"summary":"one line"}
\`\`\`
Use "find" for surgical replacements (must match the file EXACTLY, including indentation). Use "find": "" only when you want to replace the whole file — then put the full new contents in "replace". Omit the block entirely when only explanation is needed.`,
    edit: `The user asked you to change code. Return the fixed code, not a lecture.
Finish with exactly one fenced \`codepad-edit\` JSON block containing the minimal edits required.
You may include several edits across files. Keep untouched code untouched.`,
    explain: `Explain what the given code does: purpose, control flow, notable APIs, and any pitfalls.
Do not emit a codepad-edit block unless the code is actually broken; if it is broken, explain first and then propose the fix.`,
    trace: `You are generating a REFERENCE SOLUTION for Trace Mode. A beginner will type their own version next to yours, so the reference must be clean, well-commented teaching code.
Return strict JSON only, no prose, matching:
{"html":"...","css":"...","js":"...","plan":["step 1","step 2","step 3"]}
- html: full body markup only (no <html>/<head>, no <style>, no <script>).
- css: full stylesheet, scoped to classes you created.
- js: full script, vanilla, defensive (null checks).
- plan: 3-6 short ordered steps written to a beginner, describing what they should build in their own words.
Keep the whole solution under ~220 lines so it stays readable beside the user's code.`,
    review: `Review the code like a senior engineer doing a friendly code review.
List concrete issues with severity (bug / a11y / perf / style), each with the smallest fix.
Then emit one \`codepad-edit\` block with the fixes you consider safe to auto-apply.`,
  };
  return `${BASE}\n${TONE_HINT[tone] ?? TONE_HINT.balanced}\n${extra[mode]}`;
}

/* ─────────────────────────── Stream transport ─────────────────────────── */

export type StreamHandlers = {
  onDelta: (text: string) => void;
  onDone: (full: string) => void;
  onError: (message: string) => void;
};

export type StreamOptions = {
  apiKey: string;
  model: string;
  messages: Msg[];
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  json?: boolean;
};

export async function streamChat(opts: StreamOptions, h: StreamHandlers) {
  let res: Response;
  try {
    res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(opts.apiKey ? { "x-groq-key": opts.apiKey } : {}),
      },
      body: JSON.stringify({
        model: opts.model,
        messages: opts.messages,
        temperature: opts.temperature,
        top_p: opts.topP,
        max_tokens: opts.maxTokens,
        stream: true,
        response_format: opts.json ? { type: "json_object" } : null,
      }),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return;
    h.onError("Network error — the Codepilot proxy is unreachable.");
    return;
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status}).`;
    try {
      const j = (await res.json()) as { error?: { message?: string } };
      if (j?.error?.message) msg = j.error.message;
    } catch {
      /* ignore */
    }
    h.onError(msg);
    return;
  }
  if (!res.body) {
    h.onError("Empty response stream.");
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const raw of lines) {
        const line = raw.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const parsed = JSON.parse(data) as {
            choices?: { delta?: { content?: string }; message?: { content?: string } }[];
          };
          const delta =
            parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? "";
          if (delta) {
            full += delta;
            h.onDelta(delta);
          }
        } catch {
          /* partial frame, ignore */
        }
      }
    }
  } catch (e) {
    if ((e as Error)?.name !== "AbortError") {
      h.onError(`Stream interrupted: ${(e as Error).message}`);
    }
  }
  h.onDone(full);
}

/* ─────────────────────────── Response parsing ─────────────────────────── */

export type Edit = { file: PaneKind; find: string; replace: string; note?: string };
export type EditPlan = { edits: Edit[]; summary?: string };

const EDIT_BLOCK = /```codepad-edit\s*([\s\S]*?)```/gi;

export function extractPlan(text: string): { plan: EditPlan | null; prose: string } {
  let plan: EditPlan | null = null;
  let prose = text;
  const matches = [...text.matchAll(EDIT_BLOCK)];
  for (const m of matches) {
    const raw = m[1].trim();
    const parsed = safeJson(raw);
    if (parsed && Array.isArray(parsed.edits)) {
      const edits: Edit[] = parsed.edits
        .filter((e: any) => e && typeof e.replace === "string")
        .map((e: any) => ({
          file: normaliseFile(e.file),
          find: typeof e.find === "string" ? e.find : "",
          replace: String(e.replace),
          note: typeof e.note === "string" ? e.note : undefined,
        }))
        .filter((e: Edit) => e.file && e.replace.length > 0);
      if (edits.length) {
        plan = { edits, summary: typeof parsed.summary === "string" ? parsed.summary : undefined };
      }
    }
    prose = prose.replace(m[0], "").trim();
  }
  // Loose fallback: a bare JSON object mentioning edits.
  if (!plan) {
    const loose = text.match(/\{"edits"\s*:\s*\[[\s\S]*?\]\s*(?:,\s*"summary"[\s\S]*?)?\}/);
    if (loose) {
      const parsed = safeJson(loose[0]);
      if (parsed && Array.isArray(parsed.edits)) {
        plan = {
          edits: parsed.edits
            .filter((e: any) => e && typeof e.replace === "string")
            .map((e: any) => ({
              file: normaliseFile(e.file),
              find: typeof e.find === "string" ? e.find : "",
              replace: String(e.replace),
              note: e.note,
            })),
          summary: parsed.summary,
        };
      }
    }
  }
  return { plan, prose: prose.replace(/\n{3,}/g, "\n\n").trim() };
}

export function normaliseFile(v: unknown): PaneKind {
  const s = String(v ?? "").toLowerCase();
  if (s.includes("css") || s.includes("style")) return "css";
  if (s.includes("js") || s.includes("script") || s.includes("javascript")) return "js";
  return "html";
}

function safeJson(s: string): any {
  try {
    return JSON.parse(s);
  } catch {
    // Try to repair common model slips (trailing commas, smart quotes).
    try {
      return JSON.parse(
        s
          .replace(/[“”]/g, '"')
          .replace(/[‘’]/g, "'")
          .replace(/,\s*([}\]])/g, "$1")
      );
    } catch {
      return null;
    }
  }
}

/**
 * Apply an edit list to a file snapshot.
 * Falls back to fuzzy application (trimmed / normalised whitespace) and reports
 * which edits could not be applied so the UI can surface them.
 */
export function applyPlan(files: Files, plan: EditPlan): {
  files: Files;
  applied: number;
  failed: Edit[];
  touched: PaneKind[];
} {
  const next: Files = { ...files };
  const failed: Edit[] = [];
  const touched = new Set<PaneKind>();
  let applied = 0;

  for (const edit of plan.edits) {
    const target = next[edit.file] ?? "";
    if (!edit.find) {
      next[edit.file] = edit.replace;
      applied++;
      touched.add(edit.file);
      continue;
    }
    const idx = target.indexOf(edit.find);
    if (idx !== -1) {
      next[edit.file] = target.slice(0, idx) + edit.replace + target.slice(idx + edit.find.length);
      applied++;
      touched.add(edit.file);
      continue;
    }
    // Fuzzy: compare with normalised whitespace, line by line.
    const hit = fuzzyReplace(target, edit.find, edit.replace);
    if (hit !== null) {
      next[edit.file] = hit;
      applied++;
      touched.add(edit.file);
    } else {
      failed.push(edit);
    }
  }
  return { files: next, applied, failed, touched: [...touched] };
}

function fuzzyReplace(source: string, find: string, replace: string): string | null {
  const srcLines = source.split("\n");
  const findLines = find.split("\n").map((l) => l.trim());
  const norm = (l: string) => l.replace(/\s+/g, " ").trim();
  for (let i = 0; i <= srcLines.length - findLines.length; i++) {
    let ok = true;
    for (let j = 0; j < findLines.length; j++) {
      if (norm(srcLines[i + j]) !== norm(findLines[j])) {
        ok = false;
        break;
      }
    }
    if (ok) {
      const before = srcLines.slice(0, i);
      const after = srcLines.slice(i + findLines.length);
      return [...before, replace, ...after].join("\n");
    }
  }
  return null;
}

/* ─────────────────────────── Context assembly ─────────────────────────── */

export function fileFence(files: Files, selected?: { pane: PaneKind; text: string } | null) {
  const parts: string[] = [];
  parts.push(`Current file: index.html\n\`\`\`html\n${files.html}\n\`\`\``);
  parts.push(`Current file: style.css\n\`\`\`css\n${files.css}\n\`\`\``);
  parts.push(`Current file: script.js\n\`\`\`js\n${files.js}\n\`\`\``);
  if (selected && selected.text.trim()) {
    parts.push(
      `\nThe user has SELECTED this snippet from ${fileLabel(selected.pane)} — treat it as the focus:\n\`\`\`\n${selected.text}\n\`\`\``
    );
  }
  return parts.join("\n\n");
}

export function fileLabel(p: PaneKind) {
  return p === "html" ? "index.html" : p === "css" ? "style.css" : "script.js";
}

/** Parse a Trace Mode reference payload. */
export function parseTrace(text: string): { html: string; css: string; js: string; plan: string[] } | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  const obj = safeJson(text.slice(start, end + 1));
  if (!obj || typeof obj !== "object") return null;
  const pick = (k: string) => (typeof obj[k] === "string" ? obj[k] : "");
  const html = pick("html");
  const css = pick("css");
  const js = pick("js");
  if (!html && !css && !js) return null;
  const plan = Array.isArray(obj.plan) ? obj.plan.filter((x: unknown) => typeof x === "string") : [];
  return { html, css, js, plan };
}

/* ─────────────────────────── Ghost / diff ─────────────────────────── */

export type LineDiff = { reference: string[]; user: string[]; status: ("ok" | "bad" | "missing")[] };

/** Cheap line-level comparison, good enough for the Ghost overlay gutter. */
export function compareLines(userCode: string, referenceCode: string): LineDiff {
  const reference = referenceCode.split("\n");
  const user = userCode.split("\n");
  const norm = (l: string) => l.trim().replace(/\s*([{};:,])\s*/g, "$1").toLowerCase();
  const userSet = new Set(user.map(norm).filter(Boolean));
  const status: ("ok" | "bad" | "missing")[] = reference.map((l) => {
    if (!l.trim()) return "ok";
    return userSet.has(norm(l)) ? "ok" : "bad";
  });
  return { reference, user, status };
}

export function similarity(userCode: string, referenceCode: string): number {
  const { status } = compareLines(userCode, referenceCode);
  const scored = status.length || 1;
  const good = status.filter((s) => s === "ok").length;
  return Math.round((good / scored) * 100);
}
