"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { isAction, type ActionItem, type Item } from "@/lib/command/items";
import { navigateTo } from "@/lib/command/navigate";
import {
  buildStandardActions,
  type ActionCopy,
  type StandardAction,
} from "@/lib/command/standard-actions";
import type { SearchEntry } from "@/lib/command/types";
import { haptic } from "@/lib/haptics";
import type { SceneLevel, StandardPrefs } from "@/lib/prefs/standard";
import { useAfterClose } from "@/components/semantic/command/use-after-close";
import { useCommandData } from "@/components/semantic/command/use-command-data";

const COPIED_CLOSE_DELAY_MS = 700;
const ANNOUNCEMENT_CLEAR_MS = 4000;

const SCENE_LEVEL_BY_ACTION: Record<
  "scene-auto" | "scene-low" | "scene-off",
  SceneLevel
> = {
  "scene-auto": "auto",
  "scene-low": "low",
  "scene-off": "off",
};

export const OWNER_ENTRY: SearchEntry = {
  id: "page:/owner",
  title: "Owner",
  subtitle: "Moderation sign-in",
  group: "Pages",
  href: "/owner",
  keywords: ["moderate", "sign in", "admin"],
};

type GoSequence = (
  query: string,
  startedAt: number | null,
  event: KeyboardEvent,
  now: number
) => string | undefined;

/**
 * When a key was pressed, in `Date.now()` time, from the event's own stamp
 * rather than the moment it is handled: a main thread busy between the two
 * keys of the `g` jump (a 3D scene compiling its shaders, say) delays their
 * delivery, and must not stretch the jump past its window. A runtime that
 * still stamps events in epoch time is read as is.
 */
function pressedAt(event: Event): number {
  const stamp = event.timeStamp;
  return stamp > 1e12 ? stamp : performance.timeOrigin + stamp;
}

/**
 * Everything the ⌘K dialog does, without markup, for editions on the
 * standard preferences: the index and groups, running actions, navigating
 * once the dialog has closed, ⌘/Ctrl-click for a new tab, the `g` jump from
 * an empty field, and the live announcement. The edition renders cmdk inside
 * its own Dialog and spreads the returned handlers.
 */
export function useCommandDialog({
  open,
  onOpenChange,
  prefs,
  setPrefs,
  copy,
  goSequence,
  hrefForUpdate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefs: StandardPrefs;
  setPrefs: (patch: Partial<StandardPrefs>) => void;
  copy: ActionCopy;
  goSequence: GoSequence;
  hrefForUpdate: (year: string) => string;
}) {
  const router = useRouter();
  const { close, closeLater, onDialogOpenChange, onOpenChangeComplete } =
    useAfterClose(open, onOpenChange);
  const newTab = React.useRef(false);
  const goStartedAt = React.useRef<number | null>(null);
  /** When `g` went down in an empty field, until the field takes it. */
  const goKeyAt = React.useRef<number | null>(null);

  const [search, setSearch] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [announcement, setAnnouncement] = React.useState("");

  React.useEffect(() => {
    if (!announcement) return;
    const timer = window.setTimeout(
      () => setAnnouncement(""),
      ANNOUNCEMENT_CLEAR_MS
    );
    return () => window.clearTimeout(timer);
  }, [announcement]);

  const go = (href: string) =>
    close(() => navigateTo(href, (to) => router.push(to)));

  const { theme, motion, sound, scene } = prefs;
  const makeActions = React.useCallback(
    (email: string | undefined) =>
      buildStandardActions(copy, { email, theme, motion, sound, scene }),
    [copy, theme, motion, sound, scene]
  );

  const data = useCommandData({
    open,
    search,
    makeActions,
    hrefForUpdate,
    ownerEntry: OWNER_ENTRY,
  });
  const email = data.index?.email;

  const runAction = (item: ActionItem<StandardAction>) => {
    switch (item.action) {
      case "copy-email": {
        if (!email) break;
        const address = email;
        navigator.clipboard.writeText(address).then(
          () => {
            haptic("success");
            setAnnouncement(`Copied ${address} to the clipboard`);
            setCopiedId(item.id);
            closeLater(COPIED_CLOSE_DELAY_MS);
          },
          () => setAnnouncement(`Couldn't copy. The email is ${address}`)
        );
        break;
      }
      case "resume":
        go("/resume");
        break;
      case "toggle-theme":
        close(() => {
          const isDark = document.documentElement.dataset.theme === "dark";
          setPrefs({ theme: isDark ? "light" : "dark" });
        });
        break;
      case "toggle-motion":
        setPrefs({ motion: !motion });
        close();
        break;
      case "toggle-sound":
        setPrefs({ sound: !sound });
        close();
        break;
      case "scene-auto":
      case "scene-low":
      case "scene-off":
        setPrefs({ scene: SCENE_LEVEL_BY_ACTION[item.action] });
        close();
        break;
    }
  };

  const select = (item: Item<StandardAction>) => {
    if (isAction(item)) {
      runAction(item);
      return;
    }
    data.remember(item.id);
    if (newTab.current) {
      window.open(item.href, "_blank", "noopener");
      return;
    }
    go(item.href);
  };

  const trackModifier = (event: React.KeyboardEvent | React.PointerEvent) => {
    newTab.current = event.metaKey || event.ctrlKey;
  };

  return {
    ...data,
    search,
    copiedId,
    announcement,
    select,
    /** Pass to the edition's Dialog. */
    onDialogOpenChange,
    /** Pass to the edition's Dialog: resets the field and runs the queued navigation once it has left. */
    onDialogOpenChangeComplete: (next: boolean) => {
      if (!next) {
        setSearch("");
        setCopiedId(null);
      }
      onOpenChangeComplete(next);
    },
    /** Spread on cmdk's root. */
    rootProps: {
      onKeyDownCapture: trackModifier,
      onPointerDownCapture: trackModifier,
    },
    /** Spread on cmdk's input. */
    inputProps: {
      value: search,
      onValueChange: (next: string) => {
        // A lone `g` typed into an empty field may start a page jump, timed
        // from its key press (or now, for a `g` that arrived another way).
        goStartedAt.current =
          search === "" && next === "g"
            ? (goKeyAt.current ?? Date.now())
            : null;
        goKeyAt.current = null;
        setSearch(next);
      },
      onKeyDown: (event: React.KeyboardEvent) => {
        const at = pressedAt(event.nativeEvent);
        goKeyAt.current = search === "" && event.key === "g" ? at : null;
        const href = goSequence(
          search,
          goStartedAt.current,
          event.nativeEvent,
          at
        );
        if (!href) return;
        event.preventDefault();
        goStartedAt.current = null;
        go(href);
      },
    },
  };
}
