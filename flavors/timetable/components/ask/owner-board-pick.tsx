"use client";

import * as React from "react";

import { useOwner } from "@/components/semantic/ask/owner-provider";

/**
 * Shows one of two server-rendered indicators: `on` once the owner is signed
 * in, `off` until then and while the sign-in state is still unknown. It holds
 * nothing but the choice, so neither board nor poster ships in client code.
 */
export function OwnerBoardPick({
  off,
  on,
}: {
  off: React.ReactNode;
  on: React.ReactNode;
}) {
  const { ready, owner } = useOwner();
  return ready && owner ? on : off;
}
