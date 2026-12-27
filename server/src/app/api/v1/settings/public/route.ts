import { json, route } from "@/lib/errors";
import { orderingEnabled } from "@/lib/ordering";
import { getSettings, publicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const GET = route(async () => json(publicSettings(await getSettings(), orderingEnabled())));
