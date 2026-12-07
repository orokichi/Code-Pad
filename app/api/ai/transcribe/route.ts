import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GROQ_TRANSCRIBE_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const ALLOWED = new Set(["whisper-large-v3", "whisper-large-v3-turbo"]);

export async function POST(req: NextRequest) {
  const apiKey =
    req.headers.get("x-groq-key")?.trim() || process.env.GROQ_API_KEY?.trim() || "";
  if (!apiKey) {
    return Response.json(
      { error: { message: "No Groq API key configured for speech recognition." } },
      { status: 401 }
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: { message: "Expected multipart form data." } }, { status: 400 });
  }

  const file = form.get("file");
  const model = String(form.get("model") || "whisper-large-v3-turbo");
  if (!(file instanceof Blob) || file.size === 0) {
    return Response.json({ error: { message: "No audio file received." } }, { status: 400 });
  }
  if (file.size > 100 * 1024 * 1024) {
    return Response.json({ error: { message: "Audio must be under 100 MB." } }, { status: 413 });
  }
  if (!ALLOWED.has(model)) {
    return Response.json({ error: { message: "Unsupported Whisper model." } }, { status: 400 });
  }

  const upstream = new FormData();
  upstream.append("file", file, (file as File).name || "clip.webm");
  upstream.append("model", model);
  upstream.append("response_format", "json");
  if (form.get("language")) upstream.append("language", String(form.get("language")));

  let res: Response;
  try {
    res = await fetch(GROQ_TRANSCRIBE_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}` },
      body: upstream,
    });
  } catch {
    return Response.json({ error: { message: "Could not reach Groq." } }, { status: 502 });
  }

  if (!res.ok) {
    let detail = "";
    try {
      const j = (await res.json()) as { error?: { message?: string } };
      detail = j?.error?.message ?? "";
    } catch {
      /* ignore */
    }
    return Response.json(
      { error: { message: `Transcription failed. ${detail}` } },
      { status: res.status }
    );
  }

  const data = (await res.json()) as { text?: string };
  return Response.json({ text: data.text ?? "" });
}
