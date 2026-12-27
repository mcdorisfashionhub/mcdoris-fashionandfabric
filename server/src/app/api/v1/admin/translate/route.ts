import { assertCsrf } from "@/lib/csrf";
import { json, readJson, route } from "@/lib/errors";
import { rolesFor } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { requireStaff } from "@/lib/session";
import { getEnv } from "@/lib/env";
import { translateSchema, translateToSpanish } from "@/lib/translate";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * "Suggest Spanish": send English texts, get Spanish DRAFTS back. Nothing is saved. Show each draft in the Spanish box for a person to read,
 * fix and save with the normal edit form. Machine translation is a starting point, not a final text.
 * Body: { items: [{ key, text }] }  (up to 20 items, 5000 characters each, 20000 in total).
 */
export const POST = route(async (req) => {
  assertCsrf(req);
  const actor = await requireStaff(req, { roles: rolesFor("translate.use") });
  await rateLimit("translate", String(actor._id), 60, 60 * 60);
  const { items } = await readJson(req, translateSchema);
  const out = await translateToSpanish(items.map((i) => i.text));
  return json({ provider: getEnv().TRANSLATION_PROVIDER, drafts: items.map((i, n) => ({ key: i.key, text: out[n]! })), isDraft: true });
});
