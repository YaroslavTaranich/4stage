import type { CollectionConfig } from "payload";

export const Redirects: CollectionConfig = {
  slug: "page-redirects",
  admin: { hidden: true },
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: "from", type: "text", required: true, unique: true },
    { name: "page", type: "relationship", relationTo: "pages", required: true },
  ],
};
