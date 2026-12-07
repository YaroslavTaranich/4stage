import { afterEach, describe, expect, it, vi } from "vitest";

import { compositionText } from "../../src/blocks/bundleCatalogue";
import { validatePageBundles } from "../../src/blocks/makeSmetaBundles";

const uuid = "00000000-0000-4000-8000-000000000001";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Page bundle catalogue", () => {
  it("copies public role names and only fixed quantities", () => {
    expect(compositionText([
      { roleCode: "audio", roleName: "Колонки", baseQuantity: 2, quantityMode: "fixed" },
      { roleCode: "mic", roleName: "Микрофоны", baseQuantity: 5, quantityMode: "per_guests" },
    ])).toBe("- Колонки × 2\n- Микрофоны");
  });

  it("validates a newly configured bundle once across several CTAs", async () => {
    const fetchBundle = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchBundle);
    vi.stubEnv("MAKE_SMETA_URL", "http://localhost:3302");
    vi.stubEnv("FOURSTAGE_INTEGRATION_TOKEN", "test-token");

    await validatePageBundles([
      { blockType: "leadForm", id: "first", bundleId: uuid },
      { blockType: "leadForm", id: "second", bundleId: uuid },
      { blockType: "leadForm", id: "third" },
    ], []);
    expect(fetchBundle).toHaveBeenCalledTimes(1);
    expect(fetchBundle).toHaveBeenCalledWith(
      new URL(`http://localhost:3302/api/integration/bundles/${uuid}`),
      expect.objectContaining({ headers: { Authorization: "Bearer test-token" } }),
    );
  });

  it("rejects an unavailable new bundle and keeps unchanged CTAs editable", async () => {
    const fetchBundle = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetchBundle);
    vi.stubEnv("MAKE_SMETA_URL", "http://localhost:3302");
    vi.stubEnv("FOURSTAGE_INTEGRATION_TOKEN", "test-token");
    const layout = [{ blockType: "leadForm", id: "first", bundleId: uuid }];

    await validatePageBundles(layout, layout);
    expect(fetchBundle).not.toHaveBeenCalled();
    await expect(validatePageBundles(layout, [])).rejects.toMatchObject({
      data: { errors: [{ path: "layout.0.bundleId", message: "Комплект недоступен в Make Smeta." }] },
    });
  });
});
