"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { COPY } from "@/lib/funnel/copy";
import { tapHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { STEP_TITLE_ID } from "./parts";
import { SETTLE_MS } from "./PhotoChoice";

type Props = {
  value: string | undefined;
  onChoose: (value: string) => void;
  onSettled: (value: string) => void;
};

/**
 * The website's first page (owner, 2026-12-04: "פרימיום הכל... על כל המסך, כמו בטרמי"):
 * one full phone screen with no scrolling. The woman and the man fill the top half side by
 * side, a deep ground rises under them, and below sit the serif title, the two big buttons
 * (the gender answer), the goals as plain checked words and the brand. A tap on a photo or
 * its button chooses; the step moves on a moment later. Colours are the --entry-* tokens.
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
    <div className="relative isolate flex h-[100dvh] min-h-[560px] flex-col justify-end overflow-hidden bg-[var(--entry-ground)] text-center text-white">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 grid h-[70%] grid-cols-2">
        {copy.options.map((option) => (
          <button
            key={option.value}
            type="button"
            tabIndex={-1}
            onClick={() => choose(option.value)}
            className="relative block h-full w-full"
          >
            <Image
              src={option.image}
              alt=""
              fill
              priority
              sizes="(min-width: 560px) 280px, 50vw"
              className={cn("object-cover transition-transform duration-500 ease-out-expo", chosen === option.value && "scale-[1.04]")}
              style={{ objectPosition: "50% 12%" }}
            />
          </button>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_0%,transparent_30%,color-mix(in_srgb,var(--entry-ground)_45%,transparent)_44%,color-mix(in_srgb,var(--entry-ground)_88%,transparent)_56%,var(--entry-ground)_66%)]"
      />

      <div className="gutter-x pb-[max(1rem,env(safe-area-inset-bottom))]">
        <h1
          id={STEP_TITLE_ID}
          tabIndex={-1}
          className="font-[family-name:var(--funnel-title-font)] text-[clamp(2.25rem,8.5vw,2.75rem)] font-black leading-[1.05] outline-none"
        >
          {copy.title}
        </h1>
        <p className="mt-2 text-[1.125rem] font-medium leading-[1.45] text-white/90">{copy.subtitle}</p>
        <p className="mt-4 text-[0.9375rem] font-medium text-white/70">{copy.pick}</p>

        <div role="group" aria-labelledby={STEP_TITLE_ID} className="mt-2.5 grid grid-cols-2 gap-3">
          {copy.options.map((option) => {
            const on = option.value === chosen;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={on}
                onClick={() => choose(option.value)}
                className={cn(
                  "flex min-h-[64px] items-center justify-center gap-2 rounded-pill bg-[image:var(--entry-button)] font-display text-[1.5rem] font-extrabold text-[color:var(--entry-button-ink)] shadow-[0_10px_24px_rgb(0_0_0/0.28)]",
                  "transition-transform duration-[var(--dur-fast)] ease-out-expo active:scale-[0.97]",
                  on && "scale-[1.03] ring-4 ring-white/70",
                )}
              >
                {option.label}
                <span aria-hidden="true">←</span>
              </button>
            );
          })}
        </div>

        <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1">
          {copy.goals.map((goal) => (
            <li key={goal} className="flex items-center gap-1.5 whitespace-nowrap text-[0.9375rem] font-medium text-white/85">
              <span aria-hidden="true" className="font-extrabold text-[color:var(--entry-accent)]">✓</span>
              {goal}
            </li>
          ))}
        </ul>
        <p aria-label="פעילים פלוס" className="mt-4 font-display text-[1.5rem] font-extrabold leading-none">
          פעילים<span className="text-[color:var(--entry-accent)]">+</span>
        </p>
      </div>
    </div>
  );
}
