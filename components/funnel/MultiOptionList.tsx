"use client";

import { useState } from "react";
import { tapHaptic } from "@/lib/haptics";
import { playPick } from "@/lib/funnel/slider-sound";
import { cn } from "@/lib/utils";
import AnswerIcon from "./AnswerIcon";
import type { Option } from "./OptionList";
import { CHOICE_LABEL, Isolated, STEP_TITLE_ID, Tick, choiceCard } from "./parts";

type Props = {
  name: string;
  options: readonly Option[];
  selected: readonly string[];
  onToggle: (value: string) => void;
  /** Narrower cards beside the standing trainer, as OptionList's compact. */
  compact?: boolean;
};

/**
 * Several answers as native checkboxes, painted like OptionList's cards with a square tick
 * (owner, 2026-12-12: the two questions that shape the plan). The step's button moves on.
 */
export default function MultiOptionList({ name, options, selected, onToggle, compact = false }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div role="group" aria-labelledby={STEP_TITLE_ID} className="mt-6 grid gap-3">
      {options.map((option) => {
        const on = selected.includes(option.value);
        const pop = on && picked === option.value;
        return (
          <label key={option.value} className="relative block cursor-pointer">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              checked={on}
              onChange={() => {
                setPicked(option.value);
                tapHaptic();
                playPick(!on);
                onToggle(option.value);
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
              <Tick on={on} pop={pop} shape="square" />
            </span>
          </label>
        );
      })}
    </div>
  );
}
