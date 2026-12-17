import { platforms } from "@/flavors/timetable/content";
import {
  sceneLevels,
  type SceneLevel,
  type Theme,
} from "@/flavors/timetable/lib/prefs";

import {
  filter,
  isAction,
  keywordsFor,
  type ActionItem as SharedActionItem,
  type Item as SharedItem,
} from "@/lib/command/items";

export type Action =
  | "copy-email"
  | "resume"
  | "toggle-theme"
  | "toggle-motion"
  | "toggle-sound"
  | "scene-auto"
  | "scene-low"
  | "scene-off";

export type ActionItem = SharedActionItem<Action>;
export type Item = SharedItem<Action>;

export { filter, isAction, keywordsFor };

/**
 * The Pages group in platform order, named as the platforms are: Work is
 * "Experience", Changelog folds into Now (it only redirects there), and Home
 * is the concourse. Pages that aren't platforms (the owner's desk) follow.
 */
export function platformPages<T extends Item>(items: readonly T[]): T[] {
  const order = new Map(platforms.map((p, i) => [p.href, i]));
  const named = new Map(platforms.map((p) => [p.href, p.label]));
  const subtitles: Readonly<Record<string, string>> = {
    "/": "The concourse: every service",
    "/now": "Current position and service updates",
  };
  return items
    .filter((item) => isAction(item) || item.href !== "/changelog")
    .map((item) => {
      if (isAction(item)) return item;
      const title = named.get(item.href) ?? item.title;
      const subtitle = subtitles[item.href] ?? item.subtitle;
      if (title === item.title && subtitle === item.subtitle) return item;
      // The old name still finds it: "work" finds Experience.
      const keywords = [...item.keywords, item.title];
      if (item.href === "/now") keywords.push("changelog", "log");
      return { ...item, title, subtitle, keywords };
    })
    .sort((a, b) => rank(a) - rank(b));

  function rank(item: Item) {
    return isAction(item) ? 99 : (order.get(item.href) ?? 50);
  }
}

const sceneLabel: Record<SceneLevel, string> = {
  auto: "Auto",
  low: "Low",
  off: "Off",
};

function resolvedDark(theme: Theme): boolean {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

/** The Actions group: each label says what choosing it does next. */
export function buildActions({
  email,
  theme,
  motion,
  sound,
  scene,
}: {
  email?: string | undefined;
  theme: Theme;
  motion: boolean;
  sound: boolean;
  scene: SceneLevel;
}): ActionItem[] {
  const actions: ActionItem[] = [];
  if (email) {
    actions.push({
      id: "action:copy-email",
      title: "Copy email",
      subtitle: email,
      group: "Actions",
      action: "copy-email",
      keywords: ["contact", "mail", "clipboard"],
    });
  }
  actions.push(
    {
      id: "action:resume",
      title: "Open the printed guide",
      subtitle: "Printable resume",
      group: "Actions",
      action: "resume",
      keywords: ["resume", "cv", "download", "print"],
    },
    {
      id: "action:toggle-theme",
      title: resolvedDark(theme) ? "Switch to day" : "Switch to night",
      subtitle: "Enamel white or night concourse",
      group: "Actions",
      action: "toggle-theme",
      keywords: ["dark", "light", "theme", "appearance"],
    },
    {
      id: "action:toggle-motion",
      title: motion ? "Turn motion off" : "Turn motion on",
      subtitle: "Flaps, line drawing and the swinging sign",
      group: "Actions",
      action: "toggle-motion",
      keywords: ["reduced motion", "animation"],
    },
    {
      id: "action:toggle-sound",
      title: sound ? "Turn sound off" : "Turn sound on",
      subtitle: "Click sounds",
      group: "Actions",
      action: "toggle-sound",
      keywords: ["audio", "mute"],
    }
  );
  for (const level of sceneLevels) {
    actions.push({
      id: `action:scene-${level}`,
      title: `3D indicator: ${sceneLabel[level]}`,
      group: "Actions",
      action: `scene-${level}`,
      active: scene === level,
      keywords: ["quality", "performance", "webgl", "3d"],
    });
  }
  return actions;
}
