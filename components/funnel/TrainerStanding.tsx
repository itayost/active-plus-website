import type { ReactNode } from "react";

/**
 * The app's trainer standing beside the answers (owner, 2026-12-12, after the
 * reference quiz): Yulia for a woman, Meidad for a man, cut out of the same
 * workout clips the app plays. The answers take the start side (right in
 * Hebrew); the trainer stands at the end side down to the footer's hairline,
 * which cuts the legs as a floor would, so the figure stands in the page
 * rather than floating on it. Never catches a tap.
 */
const TRAINER = {
  female: { src: "/img/funnel/trainer-female-standing.webp", w: 368, h: 880 },
  male: { src: "/img/funnel/trainer-male-standing.webp", w: 219, h: 706 },
} as const;

export default function TrainerStanding({ gender, children }: { gender: "female" | "male"; children: ReactNode }) {
  const t = TRAINER[gender];
  return (
    <div className="relative mt-6 flex flex-1 flex-col overflow-y-clip">
      {/* eslint-disable-next-line @next/next/no-img-element -- a cutout with transparency, sized by its box */}
      <img
        src={t.src}
        alt=""
        aria-hidden
        width={t.w}
        height={t.h}
        fetchPriority="high"
        className="pointer-events-none absolute -bottom-12 -end-8 h-[min(28rem,calc(100%+3rem))] w-auto max-w-none object-contain"
      />
      <div className="relative z-10 w-[60%] [&>[role=radiogroup]]:mt-0 [&>[role=group]]:mt-0">{children}</div>
    </div>
  );
}
