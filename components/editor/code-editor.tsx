"use client";

import { useEffect, useRef } from "react";
import { EditorState, Compartment, type Extension, type Text } from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
  highlightSpecialChars,
  placeholder as cmPlaceholder,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { searchKeymap, highlightSelectionMatches } from "@codemirror/search";
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from "@codemirror/autocomplete";
import { syntaxHighlighting, indentOnInput, bracketMatching, indentUnit } from "@codemirror/language";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import type { PaneKind } from "@/lib/store";

export type CmThemeOptions = {
  dark: boolean;
  fontSize: number;
  lineHeight: number;
  tabSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  activeLine: boolean;
  autocomplete: boolean;
  autoCloseBrackets: boolean;
  highlightMatches: boolean;
  cursorStyle: "line" | "block" | "underline" | "bar";
  cursorBlink: boolean;
};

function languageFor(kind: PaneKind): Extension {
  if (kind === "html") return html({ autoCloseTags: true, matchClosingTags: true });
  if (kind === "css") return css();
  return javascript();
}

/* Hand-built highlighter, tuned to the CodePad palette. */
import { HighlightStyle } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

const lightHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.operatorKeyword], color: "#a21caf" },
  { tag: [t.string, t.special(t.string)], color: "#0f766e" },
  { tag: [t.number, t.bool, t.null], color: "#b45309" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#94a3b8", fontStyle: "italic" },
  { tag: [t.tagName, t.angleBracket], color: "#be123c" },
  { tag: [t.attributeName], color: "#7c3aed" },
  { tag: [t.attributeValue], color: "#0f766e" },
  { tag: [t.propertyName], color: "#0369a1" },
  { tag: [t.className, t.typeName], color: "#c2410c" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#1d4ed8" },
  { tag: [t.definition(t.variableName)], color: "#0f172a" },
  { tag: [t.variableName], color: "#334155" },
  { tag: [t.punctuation, t.bracket], color: "#64748b" },
  { tag: [t.meta, t.processingInstruction], color: "#64748b" },
  { tag: [t.heading], color: "#0f172a", fontWeight: "600" },
  { tag: [t.special(t.tagName)], color: "#0369a1" },
  { tag: [t.invalid], color: "#e11d48" },
]);

const darkHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.operatorKeyword], color: "#e879f9" },
  { tag: [t.string, t.special(t.string)], color: "#6ee7b7" },
  { tag: [t.number, t.bool, t.null], color: "#fcd34d" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#6b7280", fontStyle: "italic" },
  { tag: [t.tagName, t.angleBracket], color: "#fda4af" },
  { tag: [t.attributeName], color: "#c4b5fd" },
  { tag: [t.attributeValue], color: "#6ee7b7" },
  { tag: [t.propertyName], color: "#7dd3fc" },
  { tag: [t.className, t.typeName], color: "#fdba74" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#93c5fd" },
  { tag: [t.definition(t.variableName)], color: "#f1f5f9" },
  { tag: [t.variableName], color: "#cbd5e1" },
  { tag: [t.punctuation, t.bracket], color: "#94a3b8" },
  { tag: [t.meta, t.processingInstruction], color: "#94a3b8" },
  { tag: [t.heading], color: "#f1f5f9", fontWeight: "600" },
  { tag: [t.special(t.tagName)], color: "#a5b4fc" },
  { tag: [t.invalid], color: "#fb7185" },
]);

const cursorExt: Record<CmThemeOptions["cursorStyle"], Extension> = {
  line: [],
  bar: [],
  block: EditorView.theme({ ".cm-cursor": { borderLeftWidth: "0.55em", borderLeftColor: "currentColor", opacity: "0.55", marginLeft: "0" } }),
  underline: EditorView.theme({ ".cm-cursor": { borderLeftWidth: "0", borderBottom: "2px solid currentColor", height: "0.9em" } }),
};

export type CodeEditorProps = {
  value: string;
  onChange: (v: string) => void;
  language: PaneKind;
  theme: CmThemeOptions;
  readOnly?: boolean;
  editable?: boolean;
  placeholder?: string;
  className?: string;
  onSelectionChange?: (sel: { text: string; from: number; to: number } | null) => void;
  onMount?: (view: EditorView) => void;
  onCursor?: (line: number, col: number, selectionCount: number) => void;
  onKeydown?: (e: KeyboardEvent, view: EditorView) => boolean;
  ariaLabel?: string;
};

export function CodeEditor({
  value,
  onChange,
  language,
  theme,
  editable = true,
  placeholder,
  className = "",
  onSelectionChange,
  onMount,
  onCursor,
  onKeydown,
  ariaLabel,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onSelectionRef = useRef(onSelectionChange);
  const onCursorRef = useRef(onCursor);
  const onKeydownRef = useRef(onKeydown);
  const themeComp = useRef(new Compartment());
  const langComp = useRef(new Compartment());
  const roComp = useRef(new Compartment());
  const lastExternal = useRef(value);

  onChangeRef.current = onChange;
  onSelectionRef.current = onSelectionChange;
  onCursorRef.current = onCursor;
  onKeydownRef.current = onKeydown;

  /* ── create once ── */
  useEffect(() => {
    if (!hostRef.current) return;

    const updateListener = EditorView.updateListener.of((u) => {
      if (u.docChanged) {
        const v = u.state.doc.toString();
        lastExternal.current = v;
        onChangeRef.current(v);
      }
      if (u.selectionSet || u.docChanged) {
        const sel = u.state.selection.main;
        const text = u.state.sliceDoc(sel.from, sel.to);
        onSelectionRef.current?.(text ? { text, from: sel.from, to: sel.to } : null);
        const line = u.state.doc.lineAt(sel.head);
        const lineCount = u.state.doc.lines;
        const selected =
          sel.from !== sel.to ? u.state.sliceDoc(sel.from, sel.to).split("\n").length : 0;
        onCursorRef.current?.(line.number, sel.head - line.from + 1, selected || (lineCount ? 0 : 0));
      }
    });

    const keyInterceptor = EditorView.domEventHandlers({
      keydown(event) {
        if (!onKeydownRef.current) return false;
        return onKeydownRef.current(event, viewRef.current!);
      },
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        history(),
        drawSelection(),
        dropCursor(),
        rectangularSelection(),
        crosshairCursor(),
        highlightSpecialChars(),
        EditorView.lineWrapping,
        themeComp.current.of(themeExtensions(theme)),
        langComp.current.of(languageFor(language)),
        roComp.current.of(editable ? [] : [EditorState.readOnly.of(true), EditorView.editable.of(false)]),
        syntaxHighlighting(theme.dark ? darkHighlight : lightHighlight),
        indentOnInput(),
        bracketMatching(),
        keymap.of([
          { key: "Mod-Enter", run: () => false },
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          ...historyKeymap,
          ...completionKeymap,
          indentWithTab,
        ]),
        autocompletion({ activateOnTyping: theme.autocomplete }),
        ...(theme.autoCloseBrackets ? [closeBrackets()] : []),
        updateListener,
        keyInterceptor,
        EditorView.contentAttributes.of({
          "aria-label": ariaLabel ?? `${language} editor`,
          spellcheck: "false",
          autocapitalize: "off",
          autocorrect: "off",
        }),
        cmPlaceholder(placeholder ?? ""),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;
    onMount?.(view);
    const line = view.state.doc.lineAt(view.state.selection.main.head);
    onSelectionRef.current?.(null);
    onCursorRef.current?.(line.number, 1, 0);

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── theme reconfigure ── */
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ effects: themeComp.current.reconfigure(themeExtensions(theme)) });
    view.dispatch({ effects: roComp.current.reconfigure(editable ? [] : [EditorState.readOnly.of(true), EditorView.editable.of(false)]) });
  }, [theme, editable]);

  /* ── language reconfigure ── */
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ effects: langComp.current.reconfigure(languageFor(language)) });
  }, [language]);

  /* ── external value sync ── */
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current && value !== lastExternal.current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
        selection: { anchor: Math.min(view.state.selection.main.anchor, value.length) },
      });
      lastExternal.current = value;
    } else if (value !== current) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
      lastExternal.current = value;
    }
  }, [value]);

  return <div ref={hostRef} className={`h-full overflow-hidden ${className}`} />;
}

function themeExtensions(t: CmThemeOptions): Extension {
  const { dark } = t;
  const fg = dark ? "#e6e6e3" : "#232321";
  return [
    EditorView.theme(
      {
        "&": {
          height: "100%",
          backgroundColor: "transparent",
          color: fg,
          fontSize: `${t.fontSize}px`,
        },
        ".cm-content": {
          fontFamily: "var(--font-mono)",
          padding: "10px 0 140px",
          caretColor: "var(--accent)",
          lineHeight: String(t.lineHeight),
        },
        ".cm-line": { padding: "0 14px" },
        ".cm-gutters": {
          backgroundColor: "transparent",
          border: "none",
          paddingLeft: "6px",
          fontSize: "0.92em",
          opacity: 0.85,
        },
        ".cm-lineNumbers .cm-gutterElement": { padding: "0 6px 0 4px", minWidth: "28px" },
        ".cm-foldGutter .cm-gutterElement": { padding: "0 4px" },
        ".cm-content, .cm-gutter": { minHeight: "100%" },
        "&.cm-focused": { outline: "none" },
        ".cm-scroller": { overflow: "auto" },
        ".cm-tooltip": {
          backgroundColor: dark ? "#1c1c1a" : "#ffffff",
          border: `1px solid ${dark ? "#33332f" : "#e4e4e0"}`,
          borderRadius: "9px",
          boxShadow: "0 12px 32px -12px rgba(0,0,0,.4)",
        },
        ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
          backgroundColor: "color-mix(in oklab, var(--accent) 18%, transparent)",
          color: fg,
        },
        ...(t.cursorBlink ? {} : { ".cm-cursor": { animation: "none", opacity: "1" } }),
      },
      { dark }
    ),
    EditorView.lineWrapping,
    t.lineNumbers ? [lineNumbers(), highlightActiveLineGutter()] : [],
    t.activeLine ? highlightActiveLine() : [],
    t.highlightMatches ? highlightSelectionMatches({ highlightWordAroundCursor: true, minSelectionLength: 2 }) : [],
    cursorExt[t.cursorStyle],
    EditorView.theme({
      "&": {
        "--editor-font-size": `${t.fontSize}px`,
        "--editor-line-height": String(t.lineHeight),
      },
    }),
  ];
}

/** Programmatic helpers used by the toolbar / Codepilot. */
export function insertAtCursor(view: EditorView | null, text: string) {
  if (!view) return;
  const sel = view.state.selection.main;
  view.dispatch({
    changes: { from: sel.from, to: sel.to, insert: text },
    selection: { anchor: sel.from + text.length },
  });
  view.focus();
}

export function formatDoc(view: EditorView | null) {
  if (!view) return;
  const doc = view.state.doc.toString();
  const { lang } = guessLang(doc);
  let out = doc;
  if (lang === "css") out = formatCss(doc);
  else if (lang === "js") out = formatJs(doc);
  else out = formatHtml(doc);
  if (out.trim() === doc.trim()) return;
  view.dispatch({ changes: { from: 0, to: doc.length, insert: out } });
}

function guessLang(doc: string): { lang: "css" | "js" | "html" } {
  if (/^\s*[.#@a-zA-Z\[][^\n{]*\{/m.test(doc) && !/<[a-z]/i.test(doc)) return { lang: "css" };
  if (/function\s|=>|const\s|let\s|document\./.test(doc) && !/<[a-z]/i.test(doc)) return { lang: "js" };
  return { lang: "html" };
}

/** Very light, dependency-free pretty printer (safe on partial code). */
function reindent(src: string, openChar: string, closeChar: string) {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  let depth = 0;
  const out: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (out.length && out[out.length - 1] !== "") out.push("");
      continue;
    }
    const opens = count(line, openChar) - count(line, closeChar);
    const startsClosed = line.startsWith(closeChar);
    const d = Math.max(0, depth - (startsClosed ? 1 : 0));
    out.push("  ".repeat(d) + line);
    depth = Math.max(0, depth + opens);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
function count(s: string, ch: string) {
  let n = 0;
  for (const c of s) if (c === ch) n++;
  return n;
}

function formatCss(src: string) {
  return reindent(
    src.replace(/\s*\{\s*/g, " {\n").replace(/;\s*/g, ";\n").replace(/\s*\}\s*/g, "\n}\n"),
    "{",
    "}"
  );
}

function formatJs(src: string) {
  const pretty = src
    .replace(/\s*\{\s*/g, " {\n")
    .replace(/;\s*(?!\/\/)/g, ";\n")
    .replace(/\s*\}\s*/g, "\n}\n");
  return reindent(pretty, "{", "}");
}

function formatHtml(src: string) {
  const voidTags = /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr|!doctype)$/i;
  const tokens = src
    .replace(/>\s+</g, "><")
    .replace(/</g, "\n<")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  let depth = 0;
  const out: string[] = [];
  for (const tok of tokens) {
    const isClose = /^<\//.test(tok);
    const isSelf = /\/>$/.test(tok) || /^<!/.test(tok) || /^<[a-z0-9-]+[^>]*>$/i.test(tok) === false ? false : voidTags.test((tok.match(/^<([a-z0-9-]+)/i)?.[1] ?? "")) || /\/>$/.test(tok);
    const opens = /^<[a-z]/i.test(tok) && !isClose && !isSelf && !/<\/[a-z-]+>\s*$/i.test(tok);
    if (isClose) depth = Math.max(0, depth - 1);
    out.push("  ".repeat(depth) + tok);
    if (opens) depth++;
  }
  return out.join("\n") + "\n";
}
