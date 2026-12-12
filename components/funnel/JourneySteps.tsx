import { CheckIcon, GiftIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/**
 * Where the visitor stands after the questionnaire (owner, 2026-11-16: pay first, then the app):
 * the plan, the plan type, the first workout in the app. Done steps carry a check, the current one
 * is filled, the next one is outlined, so every page says what comes after it.
 */
const STEPS = ["התוכנית שלך", "בחירת מסלול", "אימון ראשון באפליקציה"] as const;
/** With the 7-day gift on (owner, 2026-11-25) the middle step is the gift, not a plan to choose. */
const GIFT_STEPS = ["התוכנית שלך", "7 ימים מתנה", "מתאמנים"] as const;

/** The taster (owner, 2026-12-02). */
const TASTER_STEPS = ["התוכנית שלך", "אימון במתנה", "מתאמנים"] as const;

export default function JourneySteps({ current, className, gift = false, taster = false, giftStep }: { current: 0 | 1 | 2; className?: string; gift?: boolean; taster?: boolean; giftStep?: string }) {
  return (
    <ol aria-label="השלבים עד האימון הראשון" className={cn("grid grid-cols-3 gap-2", className)}>
      {(taster ? TASTER_STEPS : gift ? [GIFT_STEPS[0], giftStep ?? GIFT_STEPS[1], GIFT_STEPS[2]] : STEPS).map((label, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={label} aria-current={now ? "step" : undefined} className="flex flex-col items-center gap-1.5 text-center">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full font-display text-[0.9375rem] font-extrabold",
                done && "bg-green-deep text-white",
                now && "bg-blue-deep text-white ring-4 ring-blue-deep/15",
                !done && !now && "border-2 border-ink-faint/40 text-ink-faint",
              )}
            >
              {done ? <CheckIcon className="h-4 w-4" /> : i + 1}
            </span>
            <span className={cn("inline-flex items-center gap-1 text-[0.875rem] font-bold leading-tight", now ? "text-ink" : "text-ink-soft")}>
              {gift && i === 1 ? <GiftIcon className="h-[18px] w-[18px] shrink-0 text-[#C98A12]" /> : null}
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
