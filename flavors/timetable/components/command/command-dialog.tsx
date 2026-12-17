"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Kbd } from "@/flavors/timetable/components/ui";
import { Dialog } from "@/flavors/timetable/components/ui/dialog";
import { setPrefs, usePrefs } from "@/flavors/timetable/lib/prefs-store";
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
  platformPages,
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

/**
 * The popup hangs from a fixed top offset at every width. The Dialog centres
 * itself from `sm` up (`sm:top-1/2`, `sm:-translate-y-1/2`), which would
 * re-centre the menu as results filter, so the `sm:` pair is overridden too.
 */
export const POPUP_CLASS =
  "top-[max(1rem,12vh)] flex w-[min(40rem,calc(100vw-2rem))] translate-y-0 flex-col overflow-hidden p-0 sm:top-[max(1rem,12vh)] sm:translate-y-0";

export type CommandDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  instant?: boolean;
};

/**
 * The ⌘K menu: cmdk (combobox, listbox, filtering, arrow/Home/End/Enter)
 * inside the shared Dialog (portal, focus trap, scroll lock, Esc).
 */
export function CommandDialog({
  open,
  onOpenChange,
  instant = false,
}: CommandDialogProps) {
  const router = useRouter();
  const prefs = usePrefs();
  const restoreFocus = React.useRef(true);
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
          setPrefs({ theme: isDark ? "light" : "dark" });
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

  const renderItem = (item: Item, value = item.id) => (
    <CommandRow
      key={value}
      value={value}
      item={item}
      search={search}
      copied={copiedId === item.id}
      onSelect={() => select(item)}
    />
  );

  return (
    <>
      <Dialog
        open={open}
        instant={instant}
        onOpenChange={(next: boolean) => {
          if (next) restoreFocus.current = true;
          onDialogOpenChange(next);
        }}
        onOpenChangeComplete={(next: boolean) => {
          if (!next) {
            setSearch("");
            setCopiedId(null);
          }
          onOpenChangeComplete(next);
        }}
        title="Search the site"
        hideHeader
        initialFocus={inputRef}
        className={POPUP_CLASS}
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
          <div
            data-dark-surface
            className="flex items-center gap-3 bg-sign px-4 text-on-sign"
          >
            <span
              aria-hidden
              className="font-mono text-mono-xs font-bold tracking-[0.1em] whitespace-nowrap text-signal uppercase"
            >
              Where to?
            </span>
            <Search
              aria-hidden
              strokeWidth={2}
              className="size-4 shrink-0 text-on-sign-soft"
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
              className="h-14 min-w-0 flex-1 bg-transparent text-base font-semibold text-on-sign outline-none placeholder:font-medium placeholder:text-on-sign-soft"
            />
            <Kbd className="hidden text-on-sign-soft fine:inline-flex">esc</Kbd>
          </div>

          <CommandList
            label="Results"
            className="max-h-[min(34rem,60svh)] min-h-0 scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-mono-xs [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-[0.1em] [&_[cmdk-group-heading]]:text-ink-soft [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group]+[cmdk-group]]:mt-1"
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
              <CommandGroup
                key={group}
                heading={group === "Pages" ? "Platforms" : group}
              >
                {(group === "Pages" ? platformPages(items) : items).map(
                  (item) => renderItem(item)
                )}
              </CommandGroup>
            ))}
          </CommandList>

          {failed && (
            <p className="border-t border-rule px-4 py-2 text-xs text-ink-faint">
              The search index didn’t load. Actions still work; reopen to retry.
            </p>
          )}

          <div
            aria-hidden
            className="hidden items-center gap-4 border-t border-rule px-4 py-2 font-mono text-mono-xs whitespace-nowrap text-ink-faint fine:sm:flex"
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
              <Kbd>g</Kbd>+ number: platform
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
