import { UnpublishButton } from "@payloadcms/ui";
import type { UnpublishButtonServerProps } from "payload";

export async function PageUnpublishButton({ id, payload, user }: UnpublishButtonServerProps) {
  if (id == null) return null;

  const page = await payload.findByID({
    collection: "pages",
    id,
    depth: 0,
    draft: false,
    disableErrors: true,
    overrideAccess: false,
    select: { siteRoot: true },
    user,
  });
  return page?.siteRoot === "home" ? null : <UnpublishButton />;
}
