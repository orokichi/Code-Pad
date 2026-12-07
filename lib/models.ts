/**
 * Groq Console model catalog.
 *
 * The display names intentionally follow the "humanised" convention used in the
 * Groq console (e.g. "GPT OSS 120B", "Llama 3.3 70B") rather than raw ids.
 * Grouped so the settings UI can separate chat models from speech models.
 */

export type ModelKind = "chat" | "speech";

export type ModelSpec = {
  id: string;
  name: string;
  family: string;
  kind: ModelKind;
  speed: string | null;
  context: string | null;
  tagline: string;
  bestFor: string;
  badge?: string;
  maxImageMb?: number;
  enterprise?: boolean;
};

export const CHAT_MODELS: ModelSpec[] = [
  {
    id: "openai/gpt-oss-120b",
    name: "GPT OSS 120B",
    family: "OpenAI OSS",
    kind: "chat",
    speed: "~500 T/s",
    context: "131,072",
    tagline: "High-performance reasoning model",
    bestFor: "Complex refactors, architecture, tricky debugging",
    badge: "Recommended",
  },
  {
    id: "openai/gpt-oss-20b",
    name: "GPT OSS 20B",
    family: "OpenAI OSS",
    kind: "chat",
    speed: "~1,000 T/s",
    context: "131,072",
    tagline: "Ultra-fast, low-cost lightweight model",
    bestFor: "Quick snippets, instant inline fixes",
  },
  {
    id: "llama-3.1-8b-instant",
    name: "Llama 3.1 8B",
    family: "Meta Llama",
    kind: "chat",
    speed: "~560 T/s",
    context: "131,072",
    tagline: "Built for speed",
    bestFor: "Rapid iterations and short Q&A",
    badge: "Enterprise",
    enterprise: true,
  },
  {
    id: "llama-3.3-70b-versatile",
    name: "Llama 3.3 70B",
    family: "Meta Llama",
    kind: "chat",
    speed: "~280 T/s",
    context: "131,072",
    tagline: "Versatile chat with tool use",
    bestFor: "Long-form guidance and everything-rounder",
    badge: "Enterprise",
    enterprise: true,
  },
];

export const SPEECH_MODELS: ModelSpec[] = [
  {
    id: "whisper-large-v3",
    name: "Whisper Large V3",
    family: "OpenAI Whisper",
    kind: "speech",
    speed: null,
    context: null,
    tagline: "High-accuracy speech recognition",
    bestFor: "Multilingual dictation with maximum accuracy",
    maxImageMb: 100,
  },
  {
    id: "whisper-large-v3-turbo",
    name: "Whisper Large V3 Turbo",
    family: "OpenAI Whisper",
    kind: "speech",
    speed: null,
    context: null,
    tagline: "Fast, cost-efficient speech recognition",
    bestFor: "Speak your prompt into the composer",
    maxImageMb: 100,
    badge: "Default",
  },
];

export const ALL_MODELS: ModelSpec[] = [...CHAT_MODELS, ...SPEECH_MODELS];

export function getModel(id: string): ModelSpec {
  return ALL_MODELS.find((m) => m.id === id) ?? CHAT_MODELS[0];
}

export function isChatModel(id: string) {
  return getModel(id).kind === "chat";
}

export const MODEL_SHORT: Record<string, string> = {
  "openai/gpt-oss-120b": "GPT OSS 120B",
  "openai/gpt-oss-20b": "GPT OSS 20B",
  "llama-3.1-8b-instant": "Llama 3.1 8B",
  "llama-3.3-70b-versatile": "Llama 3.3 70B",
  "whisper-large-v3": "Whisper Large V3",
  "whisper-large-v3-turbo": "Whisper Large V3 Turbo",
};
