"use client";

import { useEffect, useRef, useState } from "react";
import { bandOf, bmiOf, HEIGHT, scalePosition, startMetrics, verdictOf, WEIGHT, type BmiBand, type BmiVerdict } from "@/lib/funnel/bmi";
import { COPY, g } from "@/lib/funnel/copy";
import { playChime, playTick } from "@/lib/funnel/slider-sound";
import type { Answers } from "@/lib/funnel/types";
import { tapHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { ContinueButton, StepTitle, Subtitle } from "./parts";
import RulerSlider from "./RulerSlider";

type Range = { min: number; max: number };

type Props = {
  gender: Answers["gender"];
  ageGroup: Answers["age_group"];
  saved: { height_cm?: number; weight_kg?: number };
  onContinue: (metrics: { height_cm: number; weight_kg: number }) => void;
};

const BAND_COLOR: Record<BmiBand, string> = {
  under: "bg-[#7FB8E6]",
  normal: "bg-green",
  over: "bg-[#F2B544]",
  high: "bg-[#E8875A]",
};

/** The scale's four parts over 15-40, in BMI units: 15-18.5, 18.5-25, 25-30, 30-40. */
const SCALE: readonly { band: BmiBand; width: number }[] = [
  { band: "under", width: 3.5 },
  { band: "normal", width: 6.5 },
  { band: "over", width: 5 },
  { band: "high", width: 10 },
];

/**
 * Height and weight on two sliders, then the BMI (owner, 2026-12-04: "עם צלילים, חווייתי,
 * נוח, קל"). Every step of a slider ticks, higher as the value grows, and the phone taps;
 * the first move rings a soft chime as the BMI card lights up. Website only: the values
 * stay in this browser (lib/funnel/types BodyMetrics).
 */
export default function BodyMetrics({ gender, ageGroup, saved, onContinue }: Props) {
  const copy = COPY.bodyMetrics;
  const start = startMetrics(gender, ageGroup);
  const [height, setHeight] = useState(saved.height_cm ?? start.height);
  const [weight, setWeight] = useState(saved.weight_kg ?? start.weight);
  const [moved, setMoved] = useState(Boolean(saved.height_cm));
  const chimed = useRef(false);

  const change = (setter: (n: number) => void, range: Range, current: number) => (next: number) => {
    if (next === current) return;
    setter(next);
    playTick((next - range.min) / (range.max - range.min));
    tapHaptic();
    if (!chimed.current) {
      chimed.current = true;
      setMoved(true);
      window.setTimeout(playChime, 120);
    }
  };

  const bmi = bmiOf(height, weight);
  const band = bmi === null ? null : bandOf(bmi);
  const verdict = bmi === null ? null : verdictOf(bmi);
  // Reaching the very middle of the green rings the chime again, a small reward.
  const lastVerdict = useRef<BmiVerdict | null>(verdict);
  useEffect(() => {
    if (verdict === "excellent" && lastVerdict.current !== "excellent" && chimed.current) playChime();
    lastVerdict.current = verdict;
  }, [verdict]);

  return (
    <>
      <StepTitle>{g(gender, copy.title.fem, copy.title.masc)}</StepTitle>
      <Subtitle text={g(gender, copy.subtitle.fem, copy.subtitle.masc)} />
      <div className="mt-4 grid min-w-0 grid-cols-1 gap-3">
        <RulerSlider label={copy.height} unit={copy.cm} value={height} min={HEIGHT.min} max={HEIGHT.max} onChange={change(setHeight, HEIGHT, height)} />
        <RulerSlider label={copy.weight} unit={copy.kg} value={weight} min={WEIGHT.min} max={WEIGHT.max} onChange={change(setWeight, WEIGHT, weight)} />
      </div>

      {bmi !== null && band && verdict ? (
        <div
          key={moved ? "lit" : "idle"}
          className={cn(
            "mt-3 rounded-[var(--q-radius)] border-2 bg-[color:var(--q-card)] px-4 py-3 shadow-[var(--q-shadow)]",
            moved ? "funnel-pop border-[color:var(--q-selected)]" : "border-transparent",
          )}
        >
          <div className="flex items-baseline justify-between">
            <span className="text-[1.0625rem] font-semibold text-[color:var(--q-muted)]">{copy.bmiLabel}</span>
            <bdi dir="ltr" className="font-display text-[2.25rem] font-extrabold leading-none tracking-[-0.02em] text-[color:var(--q-ink)]">
              {bmi.toFixed(1)}
            </bdi>
          </div>
          <div className="relative mt-3" dir="ltr">
            <div className="flex h-3 overflow-hidden rounded-pill">
              {SCALE.map((part) => (
                <i key={part.band} className={cn("block h-full", BAND_COLOR[part.band])} style={{ flexGrow: part.width }} />
              ))}
            </div>
            <span
              aria-hidden="true"
              className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-pill border-[3px] border-white bg-ink shadow-lift-1 transition-[left] duration-200"
              style={{ left: `${scalePosition(bmi) * 100}%` }}
            />
          </div>
          <p
            key={verdict}
            className={cn("funnel-pop mt-2.5 font-display text-[1.125rem] font-bold", band === "normal" ? "text-green-deep" : "text-[color:var(--q-ink)]")}
          >
            {copy.verdicts[verdict].label}
          </p>
          <p className="text-[1rem] leading-[1.45] text-[color:var(--q-muted)]">{copy.verdicts[verdict].line}</p>
        </div>
      ) : null}

      <p className="mt-3 text-center text-[0.875rem] text-ink-soft">{copy.note}</p>
      <ContinueButton
        pinned
        label={g(gender, COPY.common.continue.fem, COPY.common.continue.masc)}
        onClick={() => onContinue({ height_cm: height, weight_kg: weight })}
      />
    </>
  );
}
