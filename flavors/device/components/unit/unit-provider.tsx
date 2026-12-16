"use client";

import * as React from "react";
import type { Program } from "@/flavors/device/lib/product";
import {
  loadPrograms,
  unitStore,
  type UnitState,
} from "@/flavors/device/lib/unit-store";

type Initial = { programs: readonly Program[]; selected: number };

type Props = {
  programs: readonly Program[];
  /** The program this page is about; other pages keep the dial where it was. */
  selected?: number | undefined;
  children: React.ReactNode;
};

const InitialContext = React.createContext<Initial | null>(null);

/**
 * Loads this page's programs into the unit and fixes what the server
 * rendered, so the first client render matches it. The 3D scene, the HTML
 * twin and the readout then all follow the one store.
 */
export function UnitProvider({ programs, selected, children }: Props) {
  const [initial] = React.useState(() => ({
    programs,
    selected: selected ?? 0,
  }));
  const [explicit] = React.useState(selected);
  React.useLayoutEffect(() => {
    loadPrograms(initial.programs, explicit);
  }, [initial, explicit]);
  return <InitialContext value={initial}>{children}</InitialContext>;
}

const subscribe = (listener: () => void) => unitStore.subscribe(listener);

/**
 * One value from the unit. During hydration it reads what the server
 * rendered; afterwards the live store, which the provider loads before
 * paint.
 */
export function useUnit<T>(
  select: (state: Initial & Partial<UnitState>) => T
): T {
  const initial = React.use(InitialContext);
  return React.useSyncExternalStore(
    subscribe,
    () => {
      const state = unitStore.getState();
      return select(state.programs.length ? state : (initial ?? state));
    },
    () => select(initial ?? unitStore.getState())
  );
}
