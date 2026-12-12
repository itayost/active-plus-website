"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { SIZES } from "@/lib/funnel/images";
import { tapHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { STEP_TITLE_ID } from "./parts";

export type PhotoChoiceOption = { value: string; label: string; image: string };

type Props = {
  options: readonly PhotoChoiceOption[];
  value: string | undefined;
  /** Photo box shape (width / height): the gender portraits stand, the age photos lie down. */
  aspect: "portrait" | "landscape";
  /** A tap selects the card. */
  onChoose: (value: string) => void;
  /**
   * The step moves on by itself, a moment after the tap so the choice is seen (gender and age,
   * owner, 2026-12-02, as in the apps). Without it the step's "המשך" moves on.
   */
  onSettled?: (value: string) => void;
};

/** How long a chosen card shows before the step moves on, as in the apps. */
export const SETTLE_MS = 150;

/**
 * Photo cards, two per row (an odd last card keeps a card's width). A tap
 * highlights the card; the step then moves on by itself (`onSettled`) or with
 * its continue button. Only the first tap moves on.
 */
export default function PhotoChoice({ options, value, aspect, onChoose, onSettled }: Props) {
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  const choose = (next: string) => {
    if (timer.current !== null) return;
    tapHaptic();
    onChoose(next);
    if (onSettled) timer.current = window.setTimeout(() => onSettled(next), SETTLE_MS);
  };

  return (
    <div role="group" aria-labelledby={STEP_TITLE_ID} className="mt-6 grid grid-cols-2 gap-3">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => choose(option.value)}
            className={cn(
              "flex flex-col overflow-hidden rounded-[var(--q-radius)] border-2 bg-[color:var(--q-card)] pb-3 text-[color:var(--q-ink)] shadow-[var(--q-shadow)]",
              "transition-[border-color,background-color,transform] duration-[var(--dur-fast)] ease-out-expo active:scale-[0.98]",
              on ? "scale-[1.02] border-[color:var(--q-selected)]" : "border-transparent hover:border-ink/15",
            )}
          >
            <span className={cn("relative block w-full", aspect === "portrait" ? "aspect-[3/4]" : "aspect-[1.6]")}>
              <Image src={option.image} alt="" fill sizes={SIZES.card} className="object-cover object-top" />
            </span>
            <span className="mt-2.5 block text-center font-display text-[1.25rem] font-bold leading-[1.3]">
              <bdi dir="ltr">{option.label}</bdi>
            </span>
          </button>
        );
      })}
    </div>
  );
}
