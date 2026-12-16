"use client";

import * as React from "react";
import { cn } from "@/flavors/device/lib/utils";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

/** Exclusive options as a selector switch on a sunk track; radio-group semantics. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onValueChange,
  className,
  ...props
}: {
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onValueChange: (value: T) => void;
  "aria-labelledby"?: string;
  className?: string;
}) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => {
        const option = options.find((entry) => entry.value === next);
        if (option) onValueChange(option.value);
      }}
      className={cn(
        "inline-flex gap-0.5 rounded-[8px] bg-sunk p-0.5",
        className
      )}
      {...props}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex h-10 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-[6px] px-3 font-mono text-label tracking-[0.06em] text-soft uppercase transition-[color,background-color,box-shadow] duration-(--duration-ui) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-data-checked:bg-raise has-data-checked:text-ink has-data-checked:shadow-key fine:hover:text-ink"
        >
          <Radio.Root
            value={option.value}
            className="absolute inset-0 cursor-pointer appearance-none opacity-0"
          />
          {option.label}
        </label>
      ))}
    </RadioGroup>
  );
}
