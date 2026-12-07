import Link from "next/link";
import {
  Logo,
  IconSparkles,
  IconGhost,
  IconArrowRight,
  IconCode,
  IconEye,
  IconShare,
  IconLayers,
  IconSun,
  IconCheck,
} from "@/components/icons";

const FEATURES = [
  {
    icon: IconCode,
    title: "An editor that gets out of the way",
    body: "HTML, CSS and JS panes with real syntax highlighting, autocomplete, bracket matching and a status bar that tracks your cursor. 40 settings to shape it exactly how you like.",
  },
  {
    icon: IconEye,
    title: "A preview worth showing off",
    body: "Device frames for laptop, tablet and phone, stage zoom, three backdrops, live reload with a tunable debounce, and a console that catches your errors as they happen.",
  },
  {
    icon: IconSparkles,
    title: "Codepilot, your pair programmer",
    body: "Select a snippet and ask. Codepilot reads your files, streams an answer, and can rewrite the code for you — or hand you a diff to approve first.",
  },
  {
    icon: IconGhost,
    title: "Trace Mode for learning",
    body: "Describe what you want to build. Codepilot writes a reference solution beside your editor; it sits faintly behind your own code so you can trace over it.",
  },
  {
    icon: IconShare,
    title: "Publish in one click",
    body: "Your whole pad compresses into the URL. Send a link and it opens full screen, forever, with no account and no database.",
  },
  {
    icon: IconLayers,
    title: "Yours to self-host",
    body: "MIT licensed, Next.js + React, zero proprietary services. Bring your own Groq key — or set one server-side and share the app with everyone.",
  },
];

const MODELS = [
  { name: "GPT OSS 120B", meta: "500 T/s · 131,072 ctx", note: "Deep reasoning and refactors" },
  { name: "GPT OSS 20B", meta: "1,000 T/s · 131,072 ctx", note: "Instant inline fixes" },
  { name: "Llama 3.1 8B", meta: "560 T/s · 131,072 ctx", note: "Rapid Q&A" },
  { name: "Llama 3.3 70B", meta: "280 T/s · 131,072 ctx", note: "Versatile, tool use" },
];

export default function Landing() {
  return (
    <main className="min-h-[100dvh] bg-[var(--app-bg)] text-[var(--fg)]">
      {/* nav */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--app-bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-5">
          <Logo size={26} className="text-[var(--accent)]" />
          <span className="text-[14px] font-semibold tracking-[-0.02em]">CodePad</span>
          <span className="ml-1 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            open source
          </span>
          <nav className="ml-auto flex items-center gap-1">
            <a
              href="https://github.com/orokichi/Code-Pad"
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost h-8 px-2.5 text-[12px]"
            >
              GitHub
            </a>
            <Link href="/editor" className="btn btn-primary h-8 gap-1 px-3 text-[12px]">
              Start coding <IconArrowRight size={12} />
            </Link>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.55]"
          style={{
            background:
              "radial-gradient(720px 380px at 18% -10%, color-mix(in oklab, var(--accent) 22%, transparent), transparent 70%), radial-gradient(600px 340px at 92% 8%, color-mix(in oklab, var(--accent) 12%, transparent), transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 sm:pt-24">
          <div className="max-w-3xl">
            <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border bg-[var(--panel-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              CodePen-style playground · AI built in · MIT licensed
            </p>
            <h1 className="text-balance text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[58px]">
              Write the web,
              <br />
              <span className="text-[var(--accent)]">with a copilot beside you.</span>
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-[var(--fg-muted)]">
              CodePad is an open-source editor for HTML, CSS and JavaScript that runs entirely in your
              browser. Instant preview, publishable links, and Codepilot — an AI pair programmer that
              explains, edits and teaches, powered by Groq.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Link href="/editor" className="btn btn-primary h-10 gap-1.5 px-4 text-[13px]">
                Open the editor <IconArrowRight size={14} />
              </Link>
              <a href="#features" className="btn h-10 px-4 text-[13px]">
                See what&apos;s inside
              </a>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--fg-dim)]">
              <span className="flex items-center gap-1">
                <IconCheck size={11} className="text-[var(--accent)]" /> No sign-up
              </span>
              <span className="flex items-center gap-1">
                <IconCheck size={11} className="text-[var(--accent)]" /> Bring your own Groq key
              </span>
              <span className="flex items-center gap-1">
                <IconSun size={11} className="text-[var(--accent)]" /> Light, dark &amp; auto
              </span>
            </div>
          </div>

          {/* mock editor */}
          <div className="mt-12 overflow-hidden rounded-2xl border bg-[var(--panel-bg)] shadow-[0_40px_100px_-60px_rgba(0,0,0,0.6)]">
            <div className="flex h-9 items-center gap-2 border-b px-3">
              <span className="h-2 w-2 rounded-full bg-rose-400/80" />
              <span className="h-2 w-2 rounded-full bg-amber-400/80" />
              <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
              <span className="ml-3 text-[10.5px] text-[var(--fg-dim)]">codepad · untitled pad</span>
              <span className="ml-auto flex items-center gap-1 rounded-md bg-[var(--accent)]/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--accent)]">
                <IconSparkles size={9} /> Codepilot · GPT OSS 120B
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[220px_1fr_1fr]">
              <div className="hidden flex-col gap-2 border-r bg-[var(--panel-2)] p-3 md:flex">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-dim)]">
                  Trace Mode
                </p>
                <p className="text-[10.5px] leading-snug text-[var(--fg-muted)]">
                  Reference solution written by Codepilot:
                </p>
                <div className="space-y-[3px] font-mono text-[8.5px] leading-[1.7] text-[var(--accent)] opacity-70">
                  <p>&lt;div class=&quot;timer&quot;&gt;</p>
                  <p>&nbsp;&nbsp;&lt;svg viewBox=&quot;0 0 120 120&quot;&gt;</p>
                  <p>&nbsp;&nbsp;&nbsp;&nbsp;&lt;circle r=&quot;52&quot; /&gt;</p>
                  <p>&nbsp;&nbsp;&lt;/svg&gt;</p>
                  <p>&nbsp;&nbsp;&lt;span id=&quot;clock&quot;&gt;25:00&lt;/span&gt;</p>
                  <p>&lt;/div&gt;</p>
                </div>
                <div className="mt-auto rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 py-1 text-[8.5px] text-amber-600 dark:text-amber-400">
                  ● 3 lines still missing
                </div>
              </div>
              <div className="border-r p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[9.5px] text-[var(--fg-dim)]">
                  <span className="h-1.5 w-1.5 rounded-sm bg-orange-400" /> index.html
                </div>
                <pre className="overflow-hidden font-mono text-[9px] leading-[1.75] text-[var(--fg-muted)]">
{`<div class="timer">
  <svg viewBox="0 0 120 120">
    <circle r="52" />
  </svg>
  <span id="clock"`}
                  <span className="rounded bg-[var(--accent)]/15 text-[var(--accent)]">&gt;25:00</span>
{`  </span>
</div>`}
                </pre>
              </div>
              <div className="relative min-h-[132px] p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[9.5px] text-[var(--fg-dim)]">
                  <span className="h-1.5 w-1.5 rounded-sm bg-sky-400" /> preview
                </div>
                <div className="flex h-[104px] items-center justify-center rounded-lg border bg-[linear-gradient(160deg,#0b1220,#0f2e25)]">
                  <div className="relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-emerald-400/30">
                    <div className="absolute inset-0 rounded-full border-2 border-emerald-400 border-r-transparent border-b-transparent" />
                    <span className="font-mono text-[9px] font-semibold text-emerald-300">25:00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* features */}
      <section id="features" className="border-t">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-[26px] font-semibold tracking-[-0.03em] sm:text-[32px]">
            Everything a playground needs — and a teacher too.
          </h2>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[var(--fg-muted)]">
            Nothing hidden behind a paywall. Every feature below runs in your browser, and the code is
            yours to fork.
          </p>
          <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group rounded-xl border bg-[var(--panel-bg)] p-4 transition-colors hover:border-[var(--accent)]/40"
              >
                <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)]/10 text-[var(--accent)]">
                  <f.icon size={15} />
                </div>
                <h3 className="text-[13.5px] font-semibold tracking-[-0.01em]">{f.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--fg-muted)]">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* models */}
      <section className="border-t bg-[var(--panel-2)]">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Bring your Groq key</h2>
              <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-[var(--fg-muted)]">
                Paste a key from Groq Console in Settings and Codepilot unlocks these models. Your key
                is stored locally and only ever sent to Groq through this app&apos;s proxy.
              </p>
            </div>
            <a
              href="https://console.groq.com/keys"
              target="_blank"
              rel="noreferrer"
              className="btn h-9 gap-1 px-3 text-[12px]"
            >
              console.groq.com <IconArrowRight size={12} />
            </a>
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {MODELS.map((m) => (
              <div key={m.name} className="rounded-xl border bg-[var(--panel-bg)] p-3">
                <p className="text-[12.5px] font-semibold">{m.name}</p>
                <p className="mt-0.5 font-mono text-[9.5px] text-[var(--fg-dim)]">{m.meta}</p>
                <p className="mt-1.5 text-[11px] text-[var(--fg-muted)]">{m.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* cta */}
      <section className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 py-16 text-center">
          <Logo size={40} className="text-[var(--accent)]" />
          <h2 className="max-w-lg text-balance text-[26px] font-semibold leading-tight tracking-[-0.03em]">
            Your next idea deserves a preview.
          </h2>
          <Link href="/editor" className="btn btn-primary h-10 gap-1.5 px-5 text-[13px]">
            Open CodePad <IconArrowRight size={14} />
          </Link>
          <p className="text-[11px] text-[var(--fg-dim)]">
            MIT licensed · Built with Next.js, CodeMirror and Groq
          </p>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-5 text-[11px] text-[var(--fg-dim)]">
          <Logo size={16} className="text-[var(--fg-muted)]" />
          <span>CodePad</span>
          <span className="text-[var(--border-strong)]">·</span>
          <a className="hover:text-[var(--fg)]" href="https://github.com/orokichi/Code-Pad" target="_blank" rel="noreferrer">
            Source
          </a>
          <span className="text-[var(--border-strong)]">·</span>
          <Link className="hover:text-[var(--fg)]" href="/editor">
            Editor
          </Link>
          <span className="ml-auto">Not affiliated with CodePen or Groq.</span>
        </div>
      </footer>
    </main>
  );
}
