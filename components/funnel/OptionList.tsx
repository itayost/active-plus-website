"use client";

import { useState } from "react";
import type { AnswerIconName } from "@/lib/funnel/copy";
import { tapHaptic } from "@/lib/haptics";
import { playPick } from "@/lib/funnel/slider-sound";
import { cn } from "@/lib/utils";
import AnswerIcon from "./AnswerIcon";
import { CHOICE_LABEL, Isolated, STEP_TITLE_ID, Tick, choiceCard } from "./parts";

export type Option = { value: string; label: string; icon?: AnswerIconName };

type Props = {
  name: string;
  options: readonly Option[];
  value: string | undefined;
  onChange: (value: string) => void;
  /** Narrow cards beside the standing trainer: body-size labels and less padding (owner, 2026-12-12). */
  compact?: boolean;
};

/**
 * Single-select answers as native radios (arrow keys, Tab and form semantics
 * from the browser), painted as 72px cards. Choosing highlights the card with
 * a short pop and nothing more: the step's "המשך" moves on (owner,
 * 2026-11-10). An option with an icon gets the apps' leading answer badge.
 */
export default function OptionList({ name, options, value, onChange, compact = false }: Props) {
  // The answer picked on this visit: only it pops, never one restored on arrival.
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div role="radiogroup" aria-labelledby={STEP_TITLE_ID} className="mt-6 grid gap-3">
      {options.map((option) => {
        const on = option.value === value;
        const pop = on && picked === option.value;
        return (
          <label key={option.value} className="relative block cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={on}
              onChange={() => {
                setPicked(option.value);
                tapHaptic();
                playPick();
                onChange(option.value);
              }}
              className="peer sr-only"
            />
            <span
              className={cn(
                choiceCard(on),
                compact && "min-h-[64px] gap-2.5 px-4 py-3 max-[420px]:gap-2 max-[420px]:px-3.5 max-[420px]:py-3",
                pop && "funnel-pop",
                "peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-blue-deep",
              )}
            >
              {option.icon ? <AnswerIcon name={option.icon} on={on} /> : null}
              <span className={cn(CHOICE_LABEL, compact && "text-[1.0625rem] leading-[1.35]")}>
                <Isolated text={option.label} />
              </span>
              <Tick on={on} pop={pop} small={compact} />
            </span>
          </label>
        );
      })}
    </div>
  );
}
