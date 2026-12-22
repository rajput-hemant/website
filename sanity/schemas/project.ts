import { FolderGit2 } from "lucide-react";
import { defineArrayMember, defineField, defineType } from "sanity";

import { isRecord } from "../../lib/guards";
import { previewTitle } from "./preview-format";

export const projectStatuses = [
  { title: "Active", value: "active" },
  { title: "Maintained", value: "maintained" },
  { title: "Work in progress", value: "wip" },
  { title: "Archived", value: "archived" },
];

export const project = defineType({
  name: "project",
  title: "Project",
  type: "document",
  icon: FolderGit2,
  fields: [
    defineField({
      name: "name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "name", maxLength: 64 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "tagline",
      type: "string",
      validation: (rule) => rule.required().max(120),
    }),
    defineField({
      name: "description",
      type: "richText",
      description: "Short: one or two paragraphs.",
    }),
    defineField({
      name: "image",
      type: "image",
      description:
        "Optional. Shown in the expanded row on wider screens; leave empty for a text-only row.",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Alternative text",
          type: "string",
          validation: (rule) =>
            rule.custom((alt, context) => {
              const { parent } = context;
              return isRecord(parent) && parent.asset && !alt
                ? "Describe the image for screen readers"
                : true;
            }),
        }),
      ],
    }),
    defineField({
      name: "sections",
      type: "array",
      description:
        "Optional. The story in parts (for example problem, approach, result). When empty, the description is split at its paragraphs.",
      of: [
        defineArrayMember({
          name: "projectSection",
          title: "Section",
          type: "object",
          fields: [
            defineField({
              name: "heading",
              type: "string",
              validation: (rule) => rule.required().max(80),
            }),
            defineField({ name: "body", type: "richText" }),
          ],
          preview: { select: { title: "heading" } },
        }),
      ],
    }),
    defineField({
      name: "figures",
      type: "array",
      description: "Optional. Images with captions, shown with the sections.",
      of: [
        defineArrayMember({
          name: "figure",
          title: "Figure",
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              title: "Alternative text",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({ name: "caption", type: "string" }),
          ],
        }),
      ],
    }),
    defineField({
      name: "stack",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
    }),
    defineField({ name: "github", title: "GitHub URL", type: "url" }),
    defineField({ name: "live", title: "Live URL", type: "url" }),
    defineField({ name: "featured", type: "boolean", initialValue: false }),
    defineField({
      name: "status",
      type: "string",
      options: {
        list: projectStatuses,
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "active",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "year",
      type: "number",
      validation: (rule) => rule.required().integer().min(2000).max(2100),
    }),
    defineField({
      name: "order",
      type: "number",
      description: "Lower comes first, after featured projects.",
    }),
  ],
  orderings: [
    {
      title: "Display order",
      name: "displayOrder",
      by: [
        { field: "featured", direction: "desc" },
        { field: "order", direction: "asc" },
      ],
    },
    {
      title: "Year, newest first",
      name: "yearDesc",
      by: [{ field: "year", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      name: "name",
      tagline: "tagline",
      featured: "featured",
      year: "year",
    },
    prepare: ({ name, tagline, featured, year }) => ({
      ...previewTitle(featured ? `★ ${name}` : name),
      subtitle: [year, tagline].filter(Boolean).join(" · "),
    }),
  },
});
