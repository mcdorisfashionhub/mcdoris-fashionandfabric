import { describe, expect, it } from "vitest";
import { checkOldSiteUrl, migrateImages, sniffImage } from "../src/lib/image-migrate";

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40)]);
const okFetch = (async () => new Response(jpeg, { status: 200 })) as unknown as typeof fetch;
const putFn = async (name: string) => ({ url: `https://blob.example/${name}` });

describe("old-site image migration", () => {
  it("accepts only https links on the old site", () => {
    expect(checkOldSiteUrl("https://mcdorisfashion.com/images/pro_all/a.jpg")).not.toBeNull();
    expect(checkOldSiteUrl("http://mcdorisfashion.com/a.jpg")).toBeNull();
    expect(checkOldSiteUrl("https://evil.com/a.jpg")).toBeNull();
    expect(checkOldSiteUrl("https://mcdorisfashion.com.evil.com/a.jpg")).toBeNull();
    expect(checkOldSiteUrl("https://user:pw@mcdorisfashion.com/a.jpg")).toBeNull();
    expect(checkOldSiteUrl("https://mcdorisfashion.com:8443/a.jpg")).toBeNull();
    expect(checkOldSiteUrl("not a url")).toBeNull();
  });
  it("recognises real images by their bytes", () => {
    expect(sniffImage(jpeg)).toBe("image/jpeg");
    expect(sniffImage(Buffer.from("<html>not an image at all</html>"))).toBeNull();
  });
  it("copies an image and gives it a clean name", async () => {
    const r = await migrateImages(["https://mcdorisfashion.com/images/pro_all/WhatsApp+Image+2023-01-10.jpeg"], "t", { fetchFn: okFetch, putFn });
    expect(r[0]).toEqual({ from: expect.any(String), to: "https://blob.example/old-site/whatsapp-image-2023-01-10.jpg", error: null });
  });
  it("reports failures per image and keeps going", async () => {
    const mixed = (async (u: string) => (u.includes("bad") ? new Response("nope", { status: 404 }) : u.includes("html") ? new Response("<html></html>".padEnd(40, " ")) : new Response(jpeg))) as unknown as typeof fetch;
    const r = await migrateImages(["https://mcdorisfashion.com/bad.jpg", "https://mcdorisfashion.com/html.jpg", "https://other.com/x.jpg", "https://mcdorisfashion.com/good.jpg"], "t", { fetchFn: mixed, putFn });
    expect(r.map((x) => !!x.to)).toEqual([false, false, false, true]);
    expect(r[0]!.error).toContain("404");
    expect(r[1]!.error).toContain("Not a JPEG");
  });
  it("refuses a redirect to another site", async () => {
    const redir = (async () => new Response(null, { status: 302, headers: { location: "https://evil.com/a.jpg" } })) as unknown as typeof fetch;
    const r = await migrateImages(["https://mcdorisfashion.com/a.jpg"], "t", { fetchFn: redir, putFn });
    expect(r[0]!.error).toContain("Redirected away");
  });
  it("refuses files over 10 MB", async () => {
    const big = (async () => new Response(Buffer.alloc(11 * 1024 * 1024, 0xff))) as unknown as typeof fetch;
    const r = await migrateImages(["https://mcdorisfashion.com/a.jpg"], "t", { fetchFn: big, putFn });
    expect(r[0]!.error).toContain("10 MB");
  });
});
