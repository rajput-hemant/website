"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Kbd } from "@/flavors/drawing-set/components/ui";
import { Dialog } from "@/flavors/drawing-set/components/ui/dialog";
import { revealTheme } from "@/flavors/drawing-set/lib/interaction/theme-reveal";
import { setPrefs, usePrefs } from "@/flavors/drawing-set/lib/prefs-store";
import {
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandList,
  CommandRoot,
} from "cmdk";
import { Search } from "lucide-react";

import { navigateTo } from "@/lib/command/navigate";
import type { SearchEntry } from "@/lib/command/types";
import { haptic } from "@/lib/haptics";
import { useAfterClose } from "@/components/semantic/command/use-after-close";
import { useCommandData } from "@/components/semantic/command/use-command-data";

import { CommandRow } from "./command-row";
import {
  buildActions,
  filter,
  isAction,
  sheetEntry,
  type ActionItem,
  type Item,
} from "./items";
import { goSequence } from "./shortcuts";

const COPIED_CLOSE_DELAY_MS = 700;
const ANNOUNCEMENT_CLEAR_MS = 4000;
const hrefForUpdate = (year: string) => `/now#log-${year}`;

const OWNER_ENTRY: SearchEntry = {
  id: "page:/owner",
  title: "Owner",
  subtitle: "Moderation sign-in",
  group: "Pages",
  href: "/owner",
  keywords: ["moderate", "sign in", "admin"],
};

export type CommandDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * The ⌘K menu: cmdk (combobox, listbox, filtering, arrow/Home/End/Enter)
 * inside the shared Dialog (portal, focus trap, scroll lock, Esc).
 */
export function CommandDialog({ open, onOpenChange }: CommandDialogProps) {
  const router = useRouter();
  const prefs = usePrefs();
  const restoreFocus = React.useRef(true);
  // Where focus was when the menu opened, so Escape returns there even when
  // a shortcut (not the trigger) opened it, e.g. focus on main after the
  // skip link.
  const lastFocus = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => {
    if (open) return;
    const remember = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) lastFocus.current = event.target;
    };
    if (document.activeElement instanceof HTMLElement)
      lastFocus.current = document.activeElement;
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, [open]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const {
    close: closeThen,
    closeLater,
    onDialogOpenChange,
    onOpenChangeComplete,
  } = useAfterClose(open, onOpenChange);
  const newTab = React.useRef(false);
  const goStartedAt = React.useRef<number | null>(null);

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

  /** `then` runs once the dialog has fully closed, after focus and scroll are released. */
  const close = React.useCallback(
    (then?: () => void, { focusBack = true } = {}) => {
      restoreFocus.current = focusBack;
      closeThen(then);
    },
    [closeThen]
  );

  const makeActions = React.useCallback(
    (email: string | undefined) =>
      buildActions({
        email,
        theme: prefs.theme,
        motion: prefs.motion,
        sound: prefs.sound,
        scene: prefs.scene,
      }),
    [prefs.theme, prefs.motion, prefs.sound, prefs.scene]
  );

  const { index, failed, hasQuery, recentEntries, groups, remember } =
    useCommandData({
      open,
      search,
      makeActions,
      hrefForUpdate,
      ownerEntry: OWNER_ENTRY,
    });
  const email = index?.email;

  const runAction = (item: ActionItem) => {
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
        close(() => navigateTo("/resume", (href) => router.push(href)), {
          focusBack: false,
        });
        break;
      case "toggle-theme":
        close(() => {
          const isDark = document.documentElement.dataset.theme === "dark";
          revealTheme(isDark ? "light" : "dark");
        });
        break;
      case "toggle-motion":
        setPrefs({ motion: !prefs.motion });
        close();
        break;
      case "toggle-sound":
        setPrefs({ sound: !prefs.sound });
        close();
        break;
      case "scene-auto":
        setPrefs({ scene: "auto" });
        close();
        break;
      case "scene-low":
        setPrefs({ scene: "low" });
        close();
        break;
      case "scene-off":
        setPrefs({ scene: "off" });
        close();
        break;
    }
  };

  const select = (item: Item) => {
    if (isAction(item)) {
      runAction(item);
      return;
    }
    remember(item.id);
    if (newTab.current) {
      window.open(item.href, "_blank", "noopener");
      return;
    }
    close(() => navigateTo(item.href, (href) => router.push(href)), {
      focusBack: false,
    });
  };

  const renderItem = (entry: Item, value = entry.id) => {
    const item = sheetEntry(entry);
    return (
      <CommandRow
        key={value}
        value={value}
        item={item}
        search={search}
        copied={copiedId === item.id}
        onSelect={() => select(item)}
      />
    );
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next: boolean) => {
          if (next) restoreFocus.current = true;
          onDialogOpenChange(next);
        }}
        onOpenChangeComplete={(next: boolean) => {
          if (!next) {
            setSearch("");
            setCopiedId(null);
            const back = lastFocus.current;
            if (
              restoreFocus.current &&
              back?.isConnected &&
              back !== document.body
            )
              back.focus({ preventScroll: true });
          }
          onOpenChangeComplete(next);
        }}
        title="Search the site"
        hideHeader
        initialFocus={inputRef}
        placement="top"
        className="flex w-[min(40rem,calc(100vw-2rem))] flex-col overflow-hidden p-0"
      >
        <CommandRoot
          label="Search the site"
          filter={filter}
          loop
          // cmdk's onSelect carries no event; remember ⌘/Ctrl for "open in a new tab".
          onKeyDownCapture={(event) => {
            newTab.current = event.metaKey || event.ctrlKey;
          }}
          onPointerDownCapture={(event) => {
            newTab.current = event.metaKey || event.ctrlKey;
          }}
          className="flex min-h-0 flex-col"
        >
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search
              aria-hidden
              strokeWidth={1.75}
              className="size-4 shrink-0 text-ink-faint"
            />
            <CommandInput
              ref={inputRef}
              value={search}
              onValueChange={(next) => {
                // A lone `g` typed into an empty field may start a page jump.
                goStartedAt.current =
                  search === "" && next === "g" ? Date.now() : null;
                setSearch(next);
              }}
              onKeyDown={(event) => {
                const href = goSequence(
                  search,
                  goStartedAt.current,
                  event.nativeEvent
                );
                if (!href) return;
                event.preventDefault();
                goStartedAt.current = null;
                close(() => navigateTo(href, (to) => router.push(to)), {
                  focusBack: false,
                });
              }}
              placeholder="Search or jump to…"
              aria-label="Search pages, projects, work and actions"
              enterKeyHint="go"
              className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-faint sm:text-sm"
            />
            <Kbd className="hidden fine:inline-flex">esc</Kbd>
          </div>

          <CommandList
            label="Results"
            className="max-h-[min(26rem,60dvh)] min-h-0 scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-mono-xs [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-ink-faint [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group]+[cmdk-group]]:mt-1"
          >
            <CommandEmpty className="px-4 py-10 text-center text-sm">
              {index ? (
                <>
                  <p className="text-ink-soft">
                    No results for “{search.trim()}”
                  </p>
                  <p className="mt-1 text-ink-faint">
                    Try a project, a company, a stack or a year.
                  </p>
                </>
              ) : (
                <p className="text-ink-faint">
                  {failed ? "Couldn’t load the search index." : "Loading…"}
                </p>
              )}
            </CommandEmpty>

            {!hasQuery && recentEntries.length > 0 && (
              <CommandGroup heading="Recent">
                {recentEntries.map((entry) =>
                  renderItem(entry, `recent:${entry.id}`)
                )}
              </CommandGroup>
            )}
            {groups.map(({ group, items }) => (
              <CommandGroup key={group} heading={group}>
                {items.map((item) => renderItem(item))}
              </CommandGroup>
            ))}
          </CommandList>

          {failed && (
            <p className="border-t border-line px-4 py-2 text-xs text-ink-faint">
              The search index didn’t load. Actions still work; reopen to retry.
            </p>
          )}

          <div
            aria-hidden
            className="hidden items-center gap-4 border-t border-line px-4 py-2 font-mono text-mono-xs text-ink-faint fine:sm:flex"
          >
            <span className="flex items-center gap-1.5">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              navigate
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>↵</Kbd>
              open
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <Kbd>g</Kbd>+ key: go to page
            </span>
          </div>
        </CommandRoot>
      </Dialog>
      <p className="sr-only" role="status">
        {announcement}
      </p>
    </>
  );
}
