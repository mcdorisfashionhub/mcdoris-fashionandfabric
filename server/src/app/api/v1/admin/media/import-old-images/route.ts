import { z } from "zod";
import { assertCsrf } from "@/lib/csrf";
import { getEnv } from "@/lib/env";
import { audit } from "@/lib/audit";
import { ApiError, json, readJson, route } from "@/lib/errors";
import { migrateImages } from "@/lib/image-migrate";
import { rolesFor } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.object({ urls: z.array(z.string().trim().max(500)).min(1).max(10) }).strict();

/**
 * Copies up to 10 images per call from the old site (mcdorisfashion.com) into our own image storage.
 * Returns `[{ from, to, error }]`: `to` is the new link to use in the product import CSV or on a product.
 * Call it again for the next batch.
 */
export const POST = route(async (req) => {
  assertCsrf(req);
  const actor = await requireStaff(req, { roles: rolesFor("catalogue.write") });
  await rateLimit("admin-image-import", String(actor._id), 60, 60 * 60);
  const token = getEnv().BLOB_READ_WRITE_TOKEN;
  if (!token) throw new ApiError(503, "UPLOADS_NOT_CONFIGURED", "Image uploads are not set up yet.");
  const { urls } = await readJson(req, schema);
  const results = await migrateImages(urls, token);
  await audit(req, actor, "media.import_old_images", { entity: "upload", entityId: "batch", after: { requested: urls.length, copied: results.filter((r) => r.to).length } });
  return json({ results });
});
