"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { COPY } from "@/lib/funnel/copy";
import { SIZES } from "@/lib/funnel/images";
import { tapHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { STEP_TITLE_ID, StepTitle } from "./parts";
import { SETTLE_MS } from "./PhotoChoice";

type Props = {
  value: string | undefined;
  onChoose: (value: string) => void;
  onSettled: (value: string) => void;
};

/**
 * The website's first page (owner, 2026-12-04): what the plan is, then the woman and the man
 * as the two big buttons (the gender answer), then the brand and the goals as plain checked
 * lines, never buttons. A tap moves on by itself, a moment later, like the photo questions.
 */
export default function GenderEntry({ value, onChoose, onSettled }: Props) {
  const [chosen, setChosen] = useState<string | undefined>(value);
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  const choose = (next: string) => {
    if (timer.current !== null) return;
    tapHaptic();
    setChosen(next);
    onChoose(next);
    timer.current = window.setTimeout(() => onSettled(next), SETTLE_MS);
  };
  const copy = COPY.entry;

  return (
    <>
      <div className="text-center">
        <StepTitle>{copy.title}</StepTitle>
        <p className="mt-2 text-[1.125rem] font-semibold leading-[1.5] text-ink/90">{copy.subtitle}</p>
        <p className="mt-4 text-[1rem] font-medium text-ink-soft">{copy.pick}</p>
      </div>

      <div role="group" aria-labelledby={STEP_TITLE_ID} className="mt-3 grid grid-cols-2 gap-3">
        {copy.options.map((option) => {
          const on = option.value === chosen;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() => choose(option.value)}
              className={cn(
                "flex flex-col overflow-hidden rounded-card bg-surface text-white shadow-lift-1",
                "transition-transform duration-[var(--dur-fast)] ease-out-expo active:scale-[0.98]",
                on && "scale-[1.02]",
              )}
            >
              <span className="relative block aspect-[3/4] w-full">
                <Image src={option.image} alt="" fill priority sizes={SIZES.card} className="object-cover object-top" />
              </span>
              <span className="flex min-h-[64px] items-center justify-center gap-2 bg-cta font-display text-[1.5rem] font-extrabold">
                {option.label}
                <span aria-hidden="true">←</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-2">
        <Image src="/img/logo.webp" alt="" width={20} height={34} className="h-[34px] w-auto mix-blend-multiply" />
        <span className="font-display text-[1.5rem] font-extrabold text-green-deep">{copy.brand}</span>
      </div>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1.5">
        {copy.goals.map((goal) => (
          <li key={goal} className="flex items-center gap-1.5 whitespace-nowrap text-[1.0625rem] font-medium text-ink/85">
            <span aria-hidden="true" className="font-extrabold text-green-deep">✓</span>
            {goal}
          </li>
        ))}
      </ul>
      <p className="mt-auto pt-6 text-center text-[0.875rem] text-ink-soft">{copy.note}</p>
    </>
  );
}
