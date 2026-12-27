import type { QueryFilter } from "mongoose";
import { connectDb } from "@/lib/db";
import { parsePaging } from "@/lib/catalogue";
import { ApiError, json, route } from "@/lib/errors";
import { rolesFor } from "@/lib/permissions";
import { requireStaff } from "@/lib/session";
import { missingSpanish, translationEnabled } from "@/lib/translate";
import { Category, type ICategory } from "@/models/Category";
import { CONTENT_KINDS, Content, type ContentKind, type IContent } from "@/models/Content";
import { Product, type IProduct } from "@/models/Product";

export const dynamic = "force-dynamic";

const empty = { $in: [null, ""] };
const productMissing: QueryFilter<IProduct> = { $or: [{ "name.es": empty }, { "description.en": { $nin: [null, ""] }, "description.es": empty }, { "unitLabel.en": { $nin: [null, ""] }, "unitLabel.es": empty }] };
const productFilter = { status: { $ne: "archived" }, ...productMissing } as QueryFilter<IProduct>;
const categoryMissing: QueryFilter<ICategory> = { $or: [{ "name.es": empty }, { "description.en": { $nin: [null, ""] }, "description.es": empty }] };

/**
 * What still needs Spanish. Without `type` you get the counts. With ?type=products|categories|content (&kind=post|page|faq|banner|gallery|job for content)
 * &page &limit you get the items: [{ id, slug?, label, fields: [{ path, en }] }]. Translate the `en` texts with POST /admin/translate, then save the
 * Spanish through the normal edit endpoint (send the whole text object with both `en` and `es`).
 */
export const GET = route(async (req) => {
  await requireStaff(req, { roles: rolesFor("translate.use") });
  const q = req.nextUrl.searchParams;
  const type = q.get("type");
  await connectDb();
  const enabled = translationEnabled();
  if (!type) {
    const [products, categories, contentItems] = await Promise.all([
      Product.countDocuments(productFilter),
      Category.countDocuments(categoryMissing),
      Content.find().select("kind data").lean<IContent[]>(),
    ]);
    const content: Record<string, number> = Object.fromEntries(CONTENT_KINDS.map((k) => [k, 0]));
    for (const c of contentItems) if (missingSpanish("data.", c.data as Record<string, unknown>).length) content[c.kind] = (content[c.kind] ?? 0) + 1;
    return json({ suggestionsEnabled: enabled, products, categories, content });
  }
  const { page, limit, skip } = parsePaging(q, 20);
  if (type === "products") {
    const filter = productFilter;
    const [list, total] = await Promise.all([
      Product.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).select("slug name description unitLabel").lean(),
      Product.countDocuments(filter),
    ]);
    return json({ suggestionsEnabled: enabled, page, limit, total, items: list.map((p) => ({ id: String(p._id), slug: p.slug, label: p.name.en, fields: missingSpanish("", { name: p.name, description: p.description, unitLabel: p.unitLabel }) })) });
  }
  if (type === "categories") {
    const [list, total] = await Promise.all([
      Category.find(categoryMissing).sort({ sortOrder: 1 }).skip(skip).limit(limit).select("slug name description").lean(),
      Category.countDocuments(categoryMissing),
    ]);
    return json({ suggestionsEnabled: enabled, page, limit, total, items: list.map((c) => ({ id: String(c._id), slug: c.slug, label: c.name.en, fields: missingSpanish("", { name: c.name, description: c.description }) })) });
  }
  if (type === "content") {
    const kind = q.get("kind") ?? "";
    if (!(CONTENT_KINDS as readonly string[]).includes(kind)) throw new ApiError(422, "VALIDATION_ERROR", `kind must be one of ${CONTENT_KINDS.join(", ")}.`, { kind: "Invalid" });
    const all = await Content.find({ kind: kind as ContentKind }).sort({ createdAt: -1 }).lean<IContent[]>();
    const need = all.map((c) => ({ c, fields: missingSpanish("data.", c.data as Record<string, unknown>) })).filter((x) => x.fields.length);
    const items = need.slice(skip, skip + limit).map(({ c, fields }) => ({ id: String(c._id), slug: c.key ?? null, label: fields[0]?.en.slice(0, 80) ?? "", fields }));
    return json({ suggestionsEnabled: enabled, page, limit, total: need.length, items });
  }
  throw new ApiError(422, "VALIDATION_ERROR", "type must be products, categories or content.", { type: "Invalid" });
});
