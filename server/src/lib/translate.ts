import { z } from "zod";
import { getEnv } from "./env";
import { ApiError } from "./errors";

export const MAX_ITEMS = 20;
export const MAX_CHARS_EACH = 5000;
export const MAX_CHARS_TOTAL = 20000;

export const translateSchema = z
  .object({
    items: z
      .array(z.object({ key: z.string().trim().min(1).max(80), text: z.string().trim().min(1).max(MAX_CHARS_EACH) }).strict())
      .min(1)
      .max(MAX_ITEMS)
      .refine((a) => a.reduce((n, i) => n + i.text.length, 0) <= MAX_CHARS_TOTAL, `Send at most ${MAX_CHARS_TOTAL} characters at a time`)
      .refine((a) => new Set(a.map((i) => i.key)).size === a.length, "Each key must be different"),
  })
  .strict();

export const translationEnabled = () => getEnv().TRANSLATION_PROVIDER !== "none";

/** English -> Spanish drafts, in the same order as the input. Never saves anything: a person must review and save each one. */
export async function translateToSpanish(texts: string[]): Promise<string[]> {
  const env = getEnv();
  if (env.TRANSLATION_PROVIDER === "none") throw new ApiError(503, "TRANSLATION_OFF", "Spanish suggestions are not switched on for this shop.");
  if (env.TRANSLATION_PROVIDER === "mock") return texts.map((t) => `[ES] ${t}`);
  const host = env.DEEPL_API_KEY!.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  try {
    const res = await fetch(`https://${host}/v2/translate`, {
      method: "POST",
      headers: { authorization: `DeepL-Auth-Key ${env.DEEPL_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ text: texts, source_lang: "EN", target_lang: "ES", preserve_formatting: true }),
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 456) throw new ApiError(503, "TRANSLATION_QUOTA", "The translation service's monthly limit is used up.");
    if (!res.ok) throw new ApiError(502, "TRANSLATION_FAILED", "The translation service could not translate this right now. Please try again.");
    const data = (await res.json()) as { translations?: { text?: string }[] };
    const out = (data.translations ?? []).map((t) => t.text ?? "");
    if (out.length !== texts.length) throw new ApiError(502, "TRANSLATION_FAILED", "The translation service gave an unexpected answer.");
    return out;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, "TRANSLATION_FAILED", "The translation service could not be reached. Please try again.");
  }
}

type Loc = { en?: string; es?: string } | undefined;
export type MissingField = { path: string; en: string };

/** Fields where English text exists but Spanish is empty. */
export function missingSpanish(prefix: string, fields: Record<string, unknown>): MissingField[] {
  const out: MissingField[] = [];
  for (const [k, v] of Object.entries(fields)) {
    const l = v as Loc;
    if (l && typeof l === "object" && typeof l.en === "string" && l.en.trim() && !(typeof l.es === "string" && l.es.trim())) out.push({ path: `${prefix}${k}`, en: l.en });
  }
  return out;
}
