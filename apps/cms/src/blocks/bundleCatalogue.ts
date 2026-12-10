export type BundleSummary = { id: string; name: string; version: number };
export type BundleItem = {
  roleCode: string;
  roleName: string;
  baseQuantity: number;
  quantityMode: string;
};
export type Bundle = BundleSummary & { items: BundleItem[]; priceFromRub?: number | null };
export type BundlePage = { items: BundleSummary[]; page: number; hasNext: boolean };

export const bundleUUID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export function compositionText(items: BundleItem[]) {
  return items.map(({ roleName, baseQuantity, quantityMode }) => (
    quantityMode === "fixed" ? `- ${roleName} × ${baseQuantity}` : `- ${roleName}`
  )).join("\n");
}
