import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodePad — write, preview and publish the web",
  description:
    "An open-source, CodePen-style playground for HTML, CSS and JavaScript with Codepilot, an AI pair-programmer powered by Groq.",
  applicationName: "CodePad",
  authors: [{ name: "CodePad contributors" }],
  keywords: ["code editor", "playground", "html", "css", "javascript", "codepen", "ai", "groq"],
  openGraph: {
    title: "CodePad",
    description: "Write, preview and publish HTML/CSS/JS — with an AI pair-programmer built in.",
    type: "website",
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f6" },
    { media: "(prefers-color-scheme: dark)", color: "#121211" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          // Apply the stored theme before first paint to avoid a flash.
          dangerouslySetInnerHTML={{
            __html: `(function(){try{
              var raw = localStorage.getItem('codepad-v1');
              var theme = 'auto', accent='emerald';
              if (raw) { var p = JSON.parse(raw); var s = p.state || p;
                if (s && s.settings) { theme = s.settings.theme || theme; accent = s.settings.accent || accent; } }
              var dark = theme === 'dark' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
              document.documentElement.classList.toggle('dark', dark);
              document.documentElement.dataset.theme = dark ? 'dark' : 'light';
              var m = {emerald:['#059669','#34d399'],violet:['#7c3aed','#a78bfa'],blue:['#2563eb','#60a5fa'],amber:['#d97706','#fbbf24'],rose:['#e11d48','#fb7185'],cyan:['#0891b2','#22d3ee'],slate:['#3f3f46','#a1a1aa']};
              var pair = m[accent] || m.emerald;
              document.documentElement.style.setProperty('--accent', dark ? pair[1] : pair[0]);
            }catch(e){}})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;1,400&family=IBM+Plex+Mono:wght@400;500;600&family=Fira+Code:wght@400;500;600&family=Source+Code+Pro:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
