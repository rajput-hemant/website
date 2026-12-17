import type { ConfigExtension } from "cn/config";

/** Teach tailwind-merge the edition's type scale, or it drops `text-title` next to a colour. */
const config: ConfigExtension = {
  extend: {
    theme: {
      text: ["label", "lead", "h3", "h2", "title", "name"],
    },
  },
};

export default config;
