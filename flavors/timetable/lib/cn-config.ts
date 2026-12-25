import type { ConfigExtension } from "cn/config";

/**
 * Teach tailwind-merge the custom type-scale and spacing tokens from
 * styles.css; otherwise `text-display` reads as a colour and
 * `text-foreground` drops it, and `mt-section` never yields to a page's own.
 */
const config: ConfigExtension = {
  extend: {
    theme: {
      text: [
        "mono-xs",
        "mono-sm",
        "mono",
        "lead",
        "h3",
        "h2",
        "statement",
        "display",
      ],
      // The spacing tokens, so a page's `mt-[…]` replaces a section's `mt-section`.
      spacing: ["section", "gutter"],
    },
  },
};

export default config;
