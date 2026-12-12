"use client";

import { useEffect, useRef, useState } from "react";
import { COPY } from "@/lib/funnel/copy";
import { PLAN_BUILD_HOLD_MS, PLAN_BUILD_MS } from "@/lib/funnel/constants";
import { planBuildPercent } from "@/lib/funnel/plan-build";
import { planChecklist } from "@/lib/funnel/plan-lines";
import { reviewsFor } from "@/lib/funnel/reviews";
import type { Answers } from "@/lib/funnel/types";
import { cn } from "@/lib/utils";
import { ContinueButton, StepTitle, STEP_TITLE_ID, Tick } from "./parts";

const RADIUS = 86;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Fine marks around the ring that light up as it fills, like a watch face. */
const TICKS = 72;

type Props = {
  /** The answers the checklist names: pain areas, daily challenges, what stopped them. */
  answers?: Answers;
  gender?: Answers["gender"];
  onDone: () => void;
};

/**
 * The loader between the questions and the time step: a ring filling to 100%
 * over PLAN_BUILD_MS, in uneven bursts (planBuildPercent), while three lines turn
 * green, then it moves on by itself.
 * Under reduced motion it is finished on arrival and waits for "המשך" instead.
 * Under the checklist, a Google review, as in the apps.
 */
export default function PlanBuilding({ answers, gender, onDone }: Props) {
  const [percent, setPercent] = useState(0);
  const [waitForTap, setWaitForTap] = useState(false);
  // The run starts once per visit to the step; a new onDone identity must not restart it.
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPercent(100);
      setWaitForTap(true);
      return;
    }
    let frame = 0;
    let hold: ReturnType<typeof setTimeout> | undefined;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      setPercent(planBuildPercent(elapsed));
      if (elapsed < PLAN_BUILD_MS) {
        frame = requestAnimationFrame(tick);
        return;
      }
      hold = setTimeout(() => done.current(), PLAN_BUILD_HOLD_MS);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(hold);
    };
  }, []);

  const items = planChecklist(answers);
  const ready = percent >= 100;

  return (
    // One screen, no scroll (owner, 2026-11-15): sizes and gaps follow the screen's height.
    <div className="flex flex-1 flex-col pb-4 pt-[1.5dvh] text-center">
      <div
        role="progressbar"
        aria-labelledby={STEP_TITLE_ID}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className={cn(
          "relative mx-auto mb-[2.5dvh] aspect-square w-[min(11rem,20dvh)] shrink-0",
          ready && "plan-ready",
        )}
      >
        <PlanRing percent={percent} ready={ready} />
      </div>
      <StepTitle>{ready ? COPY.planBuilding.ready : COPY.planBuilding.title}</StepTitle>
      <ul className="mx-auto mt-[3dvh] grid max-w-[30rem] gap-[1.8dvh] text-start">
        {items.map((item, i) => {
          const on = percent >= item.at;
          // The line being worked on now: the first not yet done.
          const current = !on && (i === 0 || percent >= items[i - 1].at);
          return (
            <li
              key={item.at}
              className={cn(
                "flex items-center gap-[0.9rem] transition-colors duration-[var(--dur)]",
                on ? "font-medium text-ink" : current ? "text-ink" : "text-ink-soft",
              )}
            >
              {current ? <WorkingTick /> : <Tick on={on} tone="green" pop />}
              <span>{item.label}</span>
            </li>
          );
        })}
      </ul>
      <Reviews answers={{ ...answers, gender }} />
      {waitForTap ? <ContinueButton pinned onClick={onDone} /> : null}
    </div>
  );
}

/**
 * The premium ring (owner, 2026-12-04, after the workout player's clock): a soft green
 * halo, a white disc with depth, a thin green arc with a glow and no moving dot, and
 * marks around it that turn green as it fills. The number sits large with a small "%".
 */
function PlanRing({ percent, ready }: { percent: number; ready: boolean }) {
  const offset = CIRCUMFERENCE * (1 - percent / 100);
  return (
    <>
      <span aria-hidden="true" className="plan-glow absolute inset-[-12%] rounded-pill bg-[radial-gradient(circle,rgba(63,191,116,0.22)_0%,rgba(63,191,116,0.07)_45%,transparent_70%)]" />
      <span
        aria-hidden="true"
        className="absolute inset-[11%] rounded-pill bg-[radial-gradient(circle_at_50%_30%,#ffffff_0%,#f6faf7_70%,#eaf2ec_100%)] shadow-[0_14px_30px_rgba(20,32,51,0.10),inset_0_-6px_14px_rgba(46,125,50,0.06)]"
      />
      <svg viewBox="0 0 200 200" aria-hidden="true" className="relative h-full w-full -rotate-90">
        <defs>
          <linearGradient id="plan-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7FE0A5" />
            <stop offset="0.55" stopColor="#3FBF74" />
            <stop offset="1" stopColor="var(--green-deep)" />
          </linearGradient>
          <filter id="plan-ring-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
        </defs>
        {Array.from({ length: TICKS }, (_, i) => {
          const a = (i / TICKS) * 2 * Math.PI;
          const lit = i / TICKS < percent / 100;
          const outer = lit ? 103 : 101.5;
          return (
            <line
              key={i}
              x1={100 + 98 * Math.cos(a)}
              y1={100 + 98 * Math.sin(a)}
              x2={100 + outer * Math.cos(a)}
              y2={100 + outer * Math.sin(a)}
              stroke={lit ? "#3FBF74" : "rgba(20,32,51,0.13)"}
              strokeWidth={lit ? 2 : 1.2}
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="rgba(46,125,50,0.08)" strokeWidth="7" />
        <circle
          cx="100"
          cy="100"
          r={RADIUS}
          fill="none"
          stroke="#3FBF74"
          strokeOpacity="0.45"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          filter="url(#plan-ring-glow)"
        />
        <circle
          cx="100"
          cy="100"
          r={RADIUS}
          fill="none"
          stroke="url(#plan-ring)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          className="forced-colors:stroke-[Highlight]"
        />
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center text-ink">
        <b dir="ltr" className="font-display text-[min(3rem,6dvh)] font-extrabold leading-none tracking-[-0.02em]">
          {percent}
          <sup className="ms-0.5 align-[0.9em] text-[0.42em] font-bold text-green-deep">%</sup>
        </b>
        <span className="mt-[0.6dvh] text-[0.875rem] font-medium text-ink-soft">
          {ready ? COPY.planBuilding.ringReady : COPY.planBuilding.ringCaption}
        </span>
      </span>
    </>
  );
}

function Reviews({ answers }: { answers: Answers }) {
  return (
    <div className="mx-auto mt-[3dvh] grid w-full max-w-[30rem] gap-2.5">
      {reviewsFor(answers).map((r) => (
        <figure key={r.id} className="rounded-card bg-surface px-5 py-[min(1rem,1.6dvh)] text-start shadow-lift-1">
          <figcaption className="flex items-center justify-between gap-3">
            <span className="font-display text-[1.0625rem] font-bold">{r.name}</span>
            <span className="inline-flex items-center gap-1.5 text-[0.875rem] text-ink-soft">
              <span aria-hidden="true" className="text-[1rem] leading-none text-star">★★★★★</span>
              <span className="sr-only">5 כוכבים</span>
              <span dir="ltr">{r.source}</span>
            </span>
          </figcaption>
          <blockquote className="mt-1.5 text-[0.9375rem] leading-[1.45] text-ink [@media(max-height:700px)]:line-clamp-2">&ldquo;{r.text}&rdquo;</blockquote>
        </figure>
      ))}
    </div>
  );
}

/** The empty circle of the line in progress, with a green arc turning in it. */
function WorkingTick() {
  return (
    <span aria-hidden="true" className="relative inline-flex h-8 w-8 shrink-0 rounded-pill border-2 border-green/25 bg-surface">
      <span className="plan-working absolute inset-[-2px] rounded-pill border-2 border-transparent border-t-green-deep" />
    </span>
  );
}
