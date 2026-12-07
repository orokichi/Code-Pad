import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

type GroqMessage = { role: "system" | "user" | "assistant"; content: string };

type Body = {
  model: string;
  messages: GroqMessage[];
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  stream?: boolean;
  response_format?: { type: "json_object" } | null;
};

const ALLOWED_MODELS = new Set([
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile",
]);

function err(message: string, status: number, extra?: Record<string, unknown>) {
  return new Response(JSON.stringify({ error: { message, ...extra } }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return err("Invalid JSON body.", 400);
  }

  const headerKey = req.headers.get("x-groq-key")?.trim() || "";
  const apiKey = headerKey || process.env.GROQ_API_KEY?.trim() || "";

  if (!apiKey) {
    return err(
      "No Groq API key. Open Settings → Codepilot and paste a key from console.groq.com/keys.",
      401,
      { code: "missing_key" }
    );
  }
  if (!body?.model || !ALLOWED_MODELS.has(body.model)) {
    return err(`Unsupported model "${body?.model ?? ""}". Choose one of the Groq console models.`, 400);
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return err("messages must be a non-empty array.", 400);
  }

  const payload: Record<string, unknown> = {
    model: body.model,
    messages: body.messages.slice(-40),
    temperature: clamp(body.temperature ?? 0.35, 0, 2),
    top_p: clamp(body.top_p ?? 1, 0, 1),
    max_completion_tokens: clamp(body.max_tokens ?? 4096, 64, 32768),
    stream: body.stream !== false,
  };
  if (body.response_format) payload.response_format = body.response_format;

  let upstream: Response;
  try {
    upstream = await fetch(GROQ_CHAT_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    return err("Could not reach Groq. Check your network connection.", 502);
  }

  if (!upstream.ok) {
    let detail = "";
    try {
      const j = (await upstream.json()) as { error?: { message?: string } };
      detail = j?.error?.message ?? "";
    } catch {
      /* ignore */
    }
    const hint =
      upstream.status === 401
        ? "The Groq API key was rejected."
        : upstream.status === 429
          ? "Rate limit reached on Groq. Try again shortly or pick a lighter model."
          : upstream.status === 404
            ? "That model id is not available on your Groq account."
            : "Groq request failed.";
    return err(`${hint}${detail ? ` — ${detail}` : ""}`, upstream.status, {
      code: "upstream",
    });
  }

  if (!payload.stream) {
    const json = await upstream.json();
    return new Response(JSON.stringify(json), {
      headers: { "content-type": "application/json" },
    });
  }

  return new Response(upstream.body, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
}

export async function GET() {
  return new Response(
    JSON.stringify({
      ok: true,
      models: [...ALLOWED_MODELS],
      serverKey: Boolean(process.env.GROQ_API_KEY),
    }),
    { headers: { "content-type": "application/json" } }
  );
}
