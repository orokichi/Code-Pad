import type { Files } from "./store";

/**
 * Builds the preview document. The runtime shim is injected first so console
 * output and runtime errors are forwarded to the parent app via postMessage.
 */

const RUNTIME = `<script>(function(){
  var SEQ = 0;
  function ser(v, depth) {
    depth = depth || 0;
    try {
      if (v === null) return "null";
      if (v === undefined) return "undefined";
      var t = typeof v;
      if (t === "string") return depth ? '"' + v + '"' : v;
      if (t === "number" || t === "boolean" || t === "bigint") return String(v);
      if (t === "function") return "ƒ " + (v.name || "anonymous") + "()";
      if (v instanceof Error) return v.name + ": " + v.message;
      if (v instanceof Element) {
        var tag = v.tagName.toLowerCase();
        var id = v.id ? "#" + v.id : "";
        var cls = v.classList && v.classList.length ? "." + Array.from(v.classList).join(".") : "";
        return "<" + tag + id + cls + ">";
      }
      if (Array.isArray(v)) {
        if (depth > 2) return "[…]";
        return "[" + v.slice(0, 12).map(function(x){ return ser(x, depth + 1); }).join(", ") + (v.length > 12 ? ", …" : "") + "]";
      }
      if (t === "object") {
        if (depth > 2) return "{…}";
        var keys = Object.keys(v).slice(0, 12);
        var body = keys.map(function(k){ return k + ": " + ser(v[k], depth + 1); }).join(", ");
        return "{ " + body + (Object.keys(v).length > 12 ? ", …" : "") + " }";
      }
      return String(v);
    } catch (e) { return "[unserialisable]"; }
  }
  function send(level, args) {
    try {
      parent.postMessage({ __codepad: true, type: "console", level: level, args: args.map(function(a){ return ser(a, 0); }), seq: SEQ++ }, "*");
    } catch (e) {}
  }
  ["log", "info", "warn", "error", "debug"].forEach(function(level) {
    var orig = console[level];
    console[level] = function() {
      send(level === "debug" ? "log" : level, Array.prototype.slice.call(arguments));
      try { orig.apply(console, arguments); } catch (e) {}
    };
  });
  window.addEventListener("error", function(e) {
    send("error", [e.message + (e.lineno ? " (line " + e.lineno + ")" : "")]);
  });
  window.addEventListener("unhandledrejection", function(e) {
    send("error", ["Unhandled promise rejection: " + (e.reason && e.reason.message ? e.reason.message : ser(e.reason))]);
  });
  document.addEventListener("click", function(e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (a && a.target !== "_blank" && a.getAttribute("href") && a.getAttribute("href").charAt(0) === "#") return;
    if (a && a.getAttribute("href") && a.target !== "_blank") {
      var href = a.getAttribute("href");
      if (href && href.indexOf("javascript:") !== 0) { e.preventDefault(); }
    }
  }, true);
  parent.postMessage({ __codepad: true, type: "ready" }, "*");
})();</script>`;

export type BuildOptions = {
  /** Extra CSS appended after the user stylesheet (used by Ghost / Trace). */
  extraCss?: string;
  /** Extra JS appended after the user script. */
  extraJs?: string;
};

export function buildPreviewDoc(files: Files, opts: BuildOptions = {}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; -webkit-font-smoothing: antialiased; }
</style>
${RUNTIME}
<style id="codepad-user-css">
${files.css}
</style>
${opts.extraCss ? `<style id="codepad-extra-css">\n${opts.extraCss}\n</style>` : ""}
</head>
<body>
${files.html}
<script id="codepad-user-js">
try {
${files.js}
} catch (err) { console.error(err && err.message ? err.message : String(err)); }
</script>
${opts.extraJs ? `<script>\n${opts.extraJs}\n</script>` : ""}
</body>
</html>`;
}

/** Full standalone page used for export / published view. */
export function buildExportDoc(files: Files, title = "CodePad") {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
${files.css}
</style>
</head>
<body>
${files.html}
<script>
${files.js}
</script>
</body>
</html>`;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
