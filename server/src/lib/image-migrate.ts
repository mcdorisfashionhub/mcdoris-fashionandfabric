import { put } from "@vercel/blob";

/**
 * Copies images from the old PHP site into our own Vercel Blob storage. Safe by design: only https links on the
 * allowed old-site hosts, redirects are re-checked, only real images, a size cap, and one failure never stops the rest.
 */

export const OLD_SITE_HOSTS = ["mcdorisfashion.com", "www.mcdorisfashion.com"];
const MAX_BYTES = 10 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type MigrateResult = { from: string; to: string | null; error: string | null };
type Deps = { fetchFn?: typeof fetch; putFn?: (name: string, body: Buffer, opts: { contentType: string }) => Promise<{ url: string }> };

export function checkOldSiteUrl(raw: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return null;
  return OLD_SITE_HOSTS.includes(u.hostname.toLowerCase()) ? u : null;
}

/** Sniffs the real file type from its first bytes, so a mislabelled or hostile file is refused. */
export function sniffImage(b: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

function cleanName(u: URL, ext: string): string {
  const last = decodeURIComponent(u.pathname.split("/").pop() ?? "image").replace(/\.[a-z0-9]+$/i, "");
  const slug = last.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "image";
  return `old-site/${slug}.${ext}`;
}

async function download(start: URL, fetchFn: typeof fetch): Promise<Buffer> {
  let url = start;
  for (let hop = 0; hop < 3; hop++) {
    const res = await fetchFn(url.toString(), { redirect: "manual", signal: AbortSignal.timeout(15000) });
    if (res.status >= 300 && res.status < 400) {
      const next = checkOldSiteUrl(new URL(res.headers.get("location") ?? "", url).toString());
      if (!next) throw new Error("Redirected away from the old site");
      url = next;
      continue;
    }
    if (!res.ok) throw new Error(`Old site answered ${res.status}`);
    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > MAX_BYTES) throw new Error("File is larger than 10 MB");
    const chunks: Buffer[] = [];
    let size = 0;
    const reader = res.body?.getReader();
    if (!reader) throw new Error("Empty response");
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        throw new Error("File is larger than 10 MB");
      }
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
  }
  throw new Error("Too many redirects");
}

export async function migrateImages(urls: string[], token: string, deps: Deps = {}): Promise<MigrateResult[]> {
  const fetchFn = deps.fetchFn ?? fetch;
  const putFn = deps.putFn ?? (async (name, body, opts) => put(name, body, { access: "public", addRandomSuffix: true, token, contentType: opts.contentType }));
  const out: MigrateResult[] = [];
  for (const raw of urls) {
    const u = checkOldSiteUrl(raw);
    if (!u) {
      out.push({ from: raw, to: null, error: "Only https links on mcdorisfashion.com are allowed" });
      continue;
    }
    try {
      const bytes = await download(u, fetchFn);
      const type = sniffImage(bytes);
      if (!type) throw new Error("Not a JPEG, PNG or WebP image");
      const blob = await putFn(cleanName(u, TYPES[type]!), bytes, { contentType: type });
      out.push({ from: raw, to: blob.url, error: null });
    } catch (e) {
      out.push({ from: raw, to: null, error: e instanceof Error ? e.message : "Failed" });
    }
  }
  return out;
}
