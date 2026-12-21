import { ValidationError, type Endpoint } from "payload";

import { bundleUUID } from "./bundleCatalogue";

export async function fetchBundleCatalogue(path: string) {
  const base = process.env.MAKE_SMETA_URL;
  const token = process.env.FOURSTAGE_INTEGRATION_TOKEN;
  if (!base || !token) throw new Error("Missing Make Smeta configuration");

  return fetch(new URL(`/api/integration/bundles${path}`, base), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
}

export function configuredPageBundles(layout: unknown) {
  if (!Array.isArray(layout)) return [];

  return layout.flatMap((block, index) => {
    if (!["leadForm", "shortCta"].includes(block?.blockType) || typeof block.bundleId !== "string") return [];
    const bundleId = block.bundleId.trim().toLowerCase();
    return bundleId ? [{ id: block.id, bundleId, path: `layout.${index}.bundleId` }] : [];
  });
}

export async function validatePageBundles(layout: unknown, previous: unknown) {
  const saved = new Map(configuredPageBundles(previous).map(({ id, bundleId }) => [id, bundleId]));
  const changed = configuredPageBundles(layout).filter(({ id, bundleId }) => (
    !id || saved.get(id) !== bundleId
  ));
  const ids = [...new Set(changed.map(({ bundleId }) => bundleId))];
  const outcomes = await Promise.all(ids.map(async (id) => {
    if (!bundleUUID.test(id)) return "Укажите UUID комплекта.";
    try {
      const response = await fetchBundleCatalogue(`/${id}`);
      if (response.ok) return null;
      if (response.status === 404) return "Комплект недоступен в Make Smeta.";
    } catch {
      return "Не удалось проверить комплект. Попробуйте позже.";
    }
    return "Не удалось проверить комплект. Попробуйте позже.";
  }));
  const messages = new Map(ids.map((id, index) => [id, outcomes[index]]));
  const errors = changed.flatMap(({ path, bundleId }) => {
    const message = messages.get(bundleId);
    return message ? [{ path, message }] : [];
  });
  if (errors.length) throw new ValidationError({ errors });
}

export const bundleCatalogueEndpoint: Endpoint = {
  path: "/make-smeta-bundles",
  method: "get",
  handler: async (req) => {
    if (!req.user) return new Response(null, { status: 401 });
    const params = new URL(req.url ?? "", "http://localhost").searchParams;
    const id = params.get("id");
    const page = params.get("page") ?? "1";
    if ((id && !bundleUUID.test(id)) || !/^\d{1,6}$/.test(page)) {
      return new Response(null, { status: 400 });
    }

    try {
      const path = id ? `/${id}` : `?page=${page}`;
      const upstream = await fetchBundleCatalogue(path);
      if (upstream.status === 404) return new Response(null, { status: 404 });
      if (!upstream.ok) throw new Error("Make Smeta request failed");
      return Response.json(await upstream.json(), { headers: { "Cache-Control": "no-store" } });
    } catch {
      return Response.json({ error: "Make Smeta недоступна" }, { status: 503 });
    }
  },
};
