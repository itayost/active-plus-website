"use client";

import { ArrowIcon, GiftIcon } from "@/components/ui/icons";

/** The one big call of the taster's pages: gold, with a slow pulse around it and an arrow that nudges on (owner, 2026-12-02). */
export default function WorkoutCta({ label, onClick, disabled = false, track }: { label: string; onClick: () => void; disabled?: boolean; track?: string }) {
  return (
    <div className="relative">
      <span aria-hidden className="cta-pulse pointer-events-none absolute inset-0 rounded-[40px] bg-[#F2B52F]" />
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        data-track={track}
        className="gift-cta relative flex min-h-[80px] w-full items-center justify-center gap-3 overflow-hidden rounded-[40px] border-2 border-white bg-[linear-gradient(180deg,#FFDD6B_0%,#F2A516_100%)] px-5 font-display text-[1.75rem] font-extrabold text-[#12351F] shadow-[0_18px_36px_rgb(214_140_10/0.5),inset_0_2px_0_rgb(255_255_255/0.7),inset_0_-4px_0_rgb(176_110_0/0.35)] transition-transform duration-[var(--dur-fast)] hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-60"
      >
        <GiftIcon className="h-8 w-8 shrink-0" />
        {label}
        <ArrowIcon className="cta-nudge h-7 w-7 shrink-0" />
      </button>
    </div>
  );
}
