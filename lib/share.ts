import LZString from "lz-string";
import type { Files } from "./store";

export type SharedPad = { files: Files; name: string };

/** Encode a pad into a URL-safe fragment (LZ + base64url). */
export function encodeShare(pad: SharedPad): string {
  const json = JSON.stringify({
    h: pad.files.html,
    c: pad.files.css,
    j: pad.files.js,
    n: pad.name,
  });
  const packed = LZString.compressToEncodedURIComponent(json);
  return packed.replace(/\+/g, "-").replace(/\//g, "_");
}

export function decodeShare(slug: string): SharedPad | null {
  try {
    const normalised = decodeURIComponent(slug).replace(/-/g, "+").replace(/_/g, "/");
    const raw = LZString.decompressFromEncodedURIComponent(normalised);
    if (!raw) return null;
    const o = JSON.parse(raw) as { h?: string; c?: string; j?: string; n?: string };
    return {
      files: { html: o.h ?? "", css: o.c ?? "", js: o.j ?? "" },
      name: o.n ?? "Shared pad",
    };
  } catch {
    return null;
  }
}
