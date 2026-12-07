"use client";

import { useMemo, useState } from "react";
import { buildExportDoc } from "@/lib/preview";
import { Logo, IconCode, IconDownload, IconExternal, IconX, IconChevron } from "@/components/icons";

export function PublishedView({
  pad,
  slug,
}: {
  pad: { files: { html: string; css: string; js: string }; name: string } | null;
  slug: string;
}) {
  const [showSource, setShowSource] = useState(false);
  const [copied, setCopied] = useState(false);

  const doc = useMemo(() => (pad ? buildExportDoc(pad.files, pad.name) : ""), [pad]);

  if (!pad) {
    return (
      <main className="dotted-bg flex min-h-[100dvh] flex-col items-center justify-center gap-4 p-6 text-center">
        <Logo size={44} className="text-[var(--accent)]" />
        <div>
          <h1 className="text-lg font-semibold">This pad link is incomplete</h1>
          <p className="mt-1 max-w-sm text-sm text-[var(--fg-muted)]">
            Published CodePad links carry the whole project inside the URL. Part of this address was
            truncated or edited, so it cannot be rebuilt.
          </p>
        </div>
        <a href="/editor" className="btn btn-primary h-9 px-4 text-[12.5px]">
          Open CodePad
        </a>
      </main>
    );
  }

  const download = () => {
    const blob = new Blob([doc], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(pad.name || "codepad").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <main className="flex h-[100dvh] flex-col bg-[var(--app-bg)]">
      <header className="flex h-10 shrink-0 items-center gap-2 border-b bg-[var(--panel-bg)] px-3">
        <Logo size={18} className="text-[var(--accent)]" />
        <span className="text-[12px] font-semibold tracking-tight">CodePad</span>
        <span className="text-[var(--fg-dim)]">/</span>
        <span className="max-w-[40vw] truncate text-[12px] text-[var(--fg-muted)]">{pad.name}</span>
        <span className="rounded-full bg-[var(--accent)]/12 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[var(--accent)]">
          published
        </span>

        <div className="ml-auto flex items-center gap-1">
          <button className="btn btn-ghost h-7 gap-1 px-2 text-[11px]" onClick={() => setShowSource((v) => !v)}>
            <IconCode size={12} /> {showSource ? "Hide source" : "View source"}
          </button>
          <button
            className="btn h-7 gap-1 px-2 text-[11px]"
            onClick={async () => {
              await navigator.clipboard.writeText(location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
          <button className="btn h-7 gap-1 px-2 text-[11px]" onClick={download}>
            <IconDownload size={12} /> .html
          </button>
          <a href="/editor" className="btn btn-primary h-7 gap-1 px-2 text-[11px]">
            <IconExternal size={12} /> Remix
          </a>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <iframe
          title={pad.name}
          srcDoc={doc}
          sandbox="allow-scripts allow-modals allow-forms allow-popups allow-presentation"
          className="h-full w-full border-0 bg-white"
        />
        {showSource && (
          <div className="absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col border-l bg-[var(--panel-bg)] shadow-2xl animate-float-in">
            <div className="flex h-9 items-center gap-2 border-b px-3">
              <IconCode size={13} className="text-[var(--accent)]" />
              <span className="text-[11.5px] font-semibold">Source</span>
              <span className="text-[10px] text-[var(--fg-dim)]">{slug.length} chars of URL</span>
              <button className="icon-btn ml-auto h-6 w-6" onClick={() => setShowSource(false)} aria-label="Close source">
                <IconX size={13} />
              </button>
            </div>
            <pre className="thin-scroll min-h-0 flex-1 overflow-auto bg-[var(--panel-2)] p-3 font-mono text-[10.5px] leading-relaxed">
              {doc}
            </pre>
          </div>
        )}
      </div>
    </main>
  );
}
