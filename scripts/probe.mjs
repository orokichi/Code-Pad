/**
 * Headless smoke probe.
 *
 * Loads the key routes and asserts the server-rendered HTML contains the
 * expected landmarks. It intentionally does not need a browser — the editor
 * mounts client-side, so this checks routing, share-link decoding and the API
 * contract instead.
 *
 *   node scripts/probe.mjs [baseUrl]
 */

import LZString from "lz-string";

const base = process.argv[2] ?? "http://localhost:3000";
let failures = 0;

function check(name, ok, extra = "") {
  if (ok) {
    console.log(`  ✓ ${name}`);
  } else {
    failures++;
    console.log(`  ✗ ${name}${extra ? ` — ${extra}` : ""}`);
  }
}

async function get(path) {
  const res = await fetch(base + path);
  return { status: res.status, text: await res.text(), headers: res.headers };
}

const slug = LZString.compressToEncodedURIComponent(
  JSON.stringify({ h: "<h1>Probe</h1>", c: "h1{color:red}", j: "console.log('probe')", n: "Probe pad" })
)
  .replace(/\+/g, "-")
  .replace(/\//g, "_");

console.log(`Probing ${base}\n`);

const home = await get("/");
check("GET / returns 200", home.status === 200);
check("landing mentions CodePad", home.text.includes("CodePad"));
check("landing links to the editor", home.text.includes('href="/editor"'));
check("landing lists GPT OSS models", home.text.includes("GPT OSS 120B"));

const editor = await get("/editor");
check("GET /editor returns 200", editor.status === 200);
check("editor ships the pad shell", editor.text.includes("CodePad"));

const pub = await get(`/p/${slug}`);
check("GET /p/[slug] returns 200", pub.status === 200);
check("share link decodes the pad name", pub.text.includes("Probe pad"));
check("share link marks the pad published", pub.text.toLowerCase().includes("published"));

const bad = await get("/p/not-a-real-slug");
check("corrupt share link degrades gracefully", bad.status === 200 && bad.text.includes("CodePad"));

const models = await get("/api/ai/chat");
let payload = {};
try {
  payload = JSON.parse(models.text);
} catch {
  /* ignore */
}
check("GET /api/ai/chat reports the catalog", Array.isArray(payload.models) && payload.models.length === 4);
check(
  "catalog matches the Groq console",
  ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "llama-3.1-8b-instant", "llama-3.3-70b-versatile"].every((m) =>
    payload.models?.includes(m)
  )
);

const noKey = await fetch(base + "/api/ai/chat", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ model: "openai/gpt-oss-20b", messages: [{ role: "user", content: "hi" }] }),
});
const noKeyBody = await noKey.json().catch(() => ({}));
check(
  "chat proxy refuses keyless requests with a helpful message",
  noKey.status === 401 || noKeyBody?.code === "missing_key" || noKeyBody?.error?.code === "missing_key",
  `status ${noKey.status}`
);

const badModel = await fetch(base + "/api/ai/chat", {
  method: "POST",
  headers: { "content-type": "application/json", "x-groq-key": "gsk_dummy" },
  body: JSON.stringify({ model: "gpt-4", messages: [{ role: "user", content: "hi" }], stream: false }),
});
check("chat proxy rejects unknown models", badModel.status === 400);

console.log(`\n${failures === 0 ? "All probes passed." : `${failures} probe(s) failed.`}`);
process.exit(failures === 0 ? 0 : 1);
