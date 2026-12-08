import type { CollectionConfig } from "payload";

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Медиафайл", plural: "Медиатека" },
  admin: {
    useAsTitle: "alt",
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "alt",
      label: "Альтернативный текст",
      type: "text",
      required: true,
    },
    {
      name: "title",
      label: "Название",
      type: "text",
    },
    {
      name: "tags",
      label: "Теги",
      type: "array",
      labels: { singular: "Тег", plural: "Теги" },
      fields: [
        {
          name: "tag",
          label: "Тег",
          type: "text",
          required: true,
        },
      ],
    },
  ],
  upload: true,
};
