"use client";

import Image from "next/image";
import { COPY } from "@/lib/funnel/copy";
import type { EntryGender } from "@/lib/funnel/entry-gender";
import { STEP_TITLE_ID } from "./parts";

type Props = { gender: EntryGender; onContinue: () => void };

/**
 * The welcome screen half of the ad-link visitors see before the age question (lib/funnel/entry-gender).
 * The entry page's look (GenderEntry) with one person and one button: the same photo the gender page
 * shows, the serif title, the goals as checked words and the brand.
 */
export default function EntryWelcome({ gender, onContinue }: Props) {
  const copy = COPY.entryWelcome;
  return (
    <div className="relative isolate flex h-[100dvh] min-h-[560px] flex-col justify-end overflow-hidden bg-[var(--entry-ground)] text-center text-white">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[70%]">
        <Image
          src={copy.images[gender]}
          alt=""
          fill
          priority
          sizes="(min-width: 560px) 560px, 100vw"
          className="object-cover"
          style={{ objectPosition: "50% 12%" }}
        />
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
        <button
          type="button"
          onClick={onContinue}
          className="mt-5 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-pill bg-[image:var(--entry-button)] font-display text-[1.5rem] font-extrabold text-[color:var(--entry-button-ink)] shadow-[0_10px_24px_rgb(0_0_0/0.28)] transition-transform duration-[var(--dur-fast)] ease-out-expo active:scale-[0.97]"
        >
          {gender === "female" ? copy.button.fem : copy.button.masc}
          <span aria-hidden="true">←</span>
        </button>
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
