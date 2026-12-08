import { requireAuthorizedSession } from "../../lib/auth-guard";

interface SpoofItem {
  id: string;
  brand: string;
  platform: string;
  chip: string;
  model: string;
  module: string;
  desc: string;
  os: string;
  ver: string;
}

interface SpoofCatalogPayload {
  total: number;
  brands: string[];
  osList: string[];
  platforms: string[];
  items: SpoofItem[];
}

export const onRequestGet: PagesFunction = async (context) => {
  const guard = await requireAuthorizedSession(context.request, context.env);
  if (!guard.ok) return guard.response;

  const assetUrl = new URL("/data/spoof_catalog.json", context.request.url);
  const res = await context.env.ASSETS.fetch(assetUrl);
  if (!res.ok) {
    return Response.json({ error: "spoof_catalog.json missing" }, { status: 500 });
  }

  const payload = (await res.json()) as SpoofCatalogPayload;
  const reqUrl = new URL(context.request.url);
  const q = (reqUrl.searchParams.get("q") || "").trim().toLowerCase();
  const brand = reqUrl.searchParams.get("brand") || "";
  const os = reqUrl.searchParams.get("os") || "";
  const platform = reqUrl.searchParams.get("platform") || "";

  let items = payload.items;
  if (brand && brand !== "ALL") {
    items = items.filter((i) => i.brand === brand);
  }
  if (os && os !== "ALL") {
    items = items.filter((i) => i.os === os);
  }
  if (platform && platform !== "ALL") {
    items = items.filter((i) => i.platform === platform);
  }
  if (q) {
    items = items.filter(
      (i) =>
        i.id.toLowerCase().includes(q) ||
        i.model.toLowerCase().includes(q) ||
        i.brand.toLowerCase().includes(q) ||
        i.chip.toLowerCase().includes(q) ||
        i.desc.toLowerCase().includes(q)
    );
  }

  return Response.json(
    {
      ...payload,
      matched: items.length,
      items,
    },
    {
      headers: { "Cache-Control": "private, no-store" },
    }
  );
};
