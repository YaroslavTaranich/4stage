import type { GlobalConfig } from "payload";

export const SiteHeader: GlobalConfig = {
  slug: "site-header",
  label: "Site Header",
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "logo",
      type: "relationship",
      relationTo: "media",
      required: false,
    },
    {
      name: "logoWidth",
      type: "number",
      required: false,
      min: 1,
      admin: {
        description: "Logo width in px (example: 152)",
      },
    },
    {
      name: "logoHeight",
      type: "number",
      required: false,
      min: 1,
      admin: {
        description: "Logo height in px (example: 38)",
      },
    },
    {
      name: "menuItems",
      type: "array",
      labels: {
        singular: "Menu Item",
        plural: "Menu Items",
      },
      fields: [
        {
          name: "label",
          type: "text",
          required: false,
          admin: {
            description: "Optional menu label override. If empty, page title will be used.",
          },
        },
        {
          name: "page",
          type: "relationship",
          relationTo: "pages",
          required: true,
        },
      ],
    },
    {
      name: "phoneText",
      type: "text",
      required: false,
    },
    {
      name: "phoneHref",
      type: "text",
      required: false,
      admin: {
        description: "Example: tel:+70000000000",
      },
    },
  ],
};
