"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import {
  Logo,
  IconSettings,
  IconShare,
  IconDownload,
  IconSave,
  IconPanelLeft,
  IconGhost,
  IconCheck,
  IconExternal,
  IconKeyboard,
  IconSun,
  IconMoon,
  IconAuto,
  IconX,
} from "@/components/icons";
import { encodeShare } from "@/lib/share";

export function Header({
  onOpenSettings,
  onToggleSidebar,
  sidebarOpen,
  onOpenTrace,
  onOpenShortcuts,
}: {
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
  onOpenTrace: () => void;
  onOpenShortcuts: () => void;
}) {
  const files = useStore((s) => s.files);
  const projectName = useStore((s) => s.projectName);
  const setProjectName = useStore((s) => s.setProjectName);
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const saveProject = useStore((s) => s.saveProject);
  const trace = useStore((s) => s.trace);

  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const cycleTheme = () => {
    const order = ["light", "dark", "auto"] as const;
    const i = order.indexOf(settings.theme);
    update({ theme: order[(i + 1) % order.length] });
  };

  const doSave = () => {
    saveProject();
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  const doShare = async () => {
    const url = `${location.origin}/p/${encodeShare({ files, name: projectName })}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
    setShareOpen(true);
  };

  const doExport = () => {
    const blob = new Blob(
      [
        `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8" />\n<meta name="viewport" content="width=device-width, initial-scale=1" />\n<title>${projectName}</title>\n<style>\n${files.css}\n</style>\n</head>\n<body>\n${files.html}\n<script>\n${files.js}\n</script>\n</body>\n</html>\n`,
      ],
      { type: "text/html" }
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${projectName.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() || "codepad"}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-[var(--panel-bg)] px-3">
        <button
          className={`icon-btn tip ${sidebarOpen ? "bg-[var(--fg)]/8 text-[var(--fg)]" : ""}`}
          onClick={onToggleSidebar}
          data-tip={sidebarOpen ? "Hide Codepilot" : "Show Codepilot"}
          aria-label="Toggle Codepilot sidebar"
          aria-pressed={sidebarOpen}
        >
          <IconPanelLeft size={16} />
        </button>

        <div className="flex items-center gap-2">
          <Logo size={24} className="text-[var(--accent)]" />
          <div className="leading-none">
            <span className="block text-[13px] font-semibold tracking-[-0.02em]">CodePad</span>
            <span className="mt-0.5 block text-[9px] text-[var(--fg-dim)]">open source playground</span>
          </div>
        </div>

        <div className="mx-1 hidden h-5 w-px bg-[var(--border)] sm:block" />

        <input
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          className="hidden w-[168px] rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[12.5px] font-medium outline-none transition-colors hover:border-[var(--border)] focus:border-[var(--accent)] focus:bg-[var(--panel-2)] sm:block"
          aria-label="Pad name"
          spellCheck={false}
        />

        <div className="ml-auto flex items-center gap-1.5">
          <button
            className={`btn h-7 gap-1.5 px-2 text-[11.5px] ${
              trace.active ? "border-[var(--accent)]/50 bg-[var(--accent)]/10 text-[var(--accent)]" : ""
            }`}
            onClick={onOpenTrace}
            aria-pressed={trace.active}
          >
            <IconGhost size={13} />
            <span className="hidden sm:inline">Trace Mode</span>
          </button>

          <button className="icon-btn tip h-7 w-7" data-tip="Keyboard shortcuts" onClick={onOpenShortcuts} aria-label="Keyboard shortcuts">
            <IconKeyboard size={14} />
          </button>

          <button
            className="icon-btn tip h-7 w-7"
            data-tip={`Theme: ${settings.theme}`}
            onClick={cycleTheme}
            aria-label={`Theme: ${settings.theme}. Click to change.`}
          >
            {settings.theme === "light" ? <IconSun size={14} /> : settings.theme === "dark" ? <IconMoon size={14} /> : <IconAuto size={14} />}
          </button>

          <button className="icon-btn tip h-7 w-7" data-tip="Settings" onClick={onOpenSettings} aria-label="Open settings">
            <IconSettings size={14} />
          </button>

          <div className="mx-0.5 h-5 w-px bg-[var(--border)]" />

          <button className="btn h-7 gap-1 px-2 text-[11.5px]" onClick={doSave}>
            {saved ? <IconCheck size={13} className="text-[var(--accent)]" /> : <IconSave size={13} />}
            <span className="hidden md:inline">{saved ? "Saved" : "Save"}</span>
          </button>

          <button className="btn h-7 gap-1 px-2 text-[11.5px]" onClick={doExport}>
            <IconDownload size={13} />
            <span className="hidden md:inline">Export</span>
          </button>

          <button className="btn btn-primary h-7 gap-1 px-2.5 text-[11.5px]" onClick={doShare}>
            {copied ? <IconCheck size={13} /> : <IconShare size={13} />}
            {copied ? "Link copied" : "Share"}
          </button>
        </div>
      </header>

      {shareOpen && <ShareModal onClose={() => setShareOpen(false)} />}
    </>
  );
}

function ShareModal({ onClose }: { onClose: () => void }) {
  const files = useStore((s) => s.files);
  const projectName = useStore((s) => s.projectName);
  const [url, setUrl] = useState("");
  const [copiedNow, setCopiedNow] = useState(false);

  useEffect(() => {
    const slug = encodeShare({ files, name: projectName });
    setUrl(`${window.location.origin}/p/${slug}`);
  }, [files, projectName]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedNow(true);
      setTimeout(() => setCopiedNow(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Share pad">
      <button className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} aria-label="Close" />
      <div className="relative w-full max-w-[460px] animate-float-in rounded-2xl border bg-[var(--panel-bg)] p-5 shadow-2xl">
        <div className="mb-1 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-[var(--accent)]">
            <IconShare size={16} />
          </div>
          <div>
            <h2 className="text-[14px] font-semibold">Publish your pad</h2>
            <p className="text-[11px] text-[var(--fg-muted)]">Share an immutable, full-screen link.</p>
          </div>
          <button className="icon-btn ml-auto h-7 w-7" onClick={onClose} aria-label="Close">
            <IconX size={14} />
          </button>
        </div>

        <p className="mt-3 text-[11.5px] leading-relaxed text-[var(--fg-muted)]">
          The whole pad — HTML, CSS, JS and its name — is compressed into the URL itself. No account,
          no database: the link keeps working anywhere it is opened.
        </p>

        <div className="mt-3 flex items-center gap-1.5">
          <input
            readOnly
            value={url}
            className="field font-mono text-[10.5px]"
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Share URL"
          />
          <button className="btn btn-primary h-[34px] shrink-0 gap-1 px-2.5 text-[11.5px]" onClick={copy}>
            {copiedNow ? <IconCheck size={12} /> : <IconShare size={12} />}
            {copiedNow ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="mt-3 flex gap-1.5">
          <a
            href={url || "#"}
            target="_blank"
            rel="noreferrer"
            className="btn h-8 flex-1 gap-1 text-[11.5px]"
          >
            <IconExternal size={12} /> Open published view
          </a>
          <button className="btn h-8 px-3 text-[11.5px]" onClick={onClose}>
            Done
          </button>
        </div>

        <p className="mt-2.5 text-[10px] leading-relaxed text-[var(--fg-dim)]">
          Tip: for a short, stable URL host this app on Vercel and the same link will resolve there.
        </p>
      </div>
    </div>
  );
}
