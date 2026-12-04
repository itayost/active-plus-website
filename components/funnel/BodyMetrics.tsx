"use client";

import { useRef, useState } from "react";
import { bandOf, bmiOf, clampTo, HEIGHT, scalePosition, WEIGHT, type BmiBand } from "@/lib/funnel/bmi";
import { COPY, g } from "@/lib/funnel/copy";
import { playChime, playTick } from "@/lib/funnel/slider-sound";
import type { Answers } from "@/lib/funnel/types";
import { tapHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { ContinueButton, StepTitle, Subtitle } from "./parts";

type Range = { min: number; max: number };

type Props = {
  gender: Answers["gender"];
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

function MetricSlider({
  label,
  unit,
  value,
  range,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  range: Range;
  onChange: (next: number) => void;
}) {
  const copy = COPY.bodyMetrics;
  const share = (value - range.min) / (range.max - range.min);
  const step = (delta: number) => onChange(clampTo(value + delta, range));
  const round = "flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-pill bg-[color:var(--q-tile)] font-display text-[1.75rem] font-bold text-[color:var(--q-ink)] active:scale-95";
  return (
    <div className="rounded-[var(--q-radius)] bg-[color:var(--q-card)] px-4 pb-3 pt-3 shadow-[var(--q-shadow)]">
      <div className="flex items-baseline justify-between">
        <span className="text-[1.0625rem] font-semibold text-[color:var(--q-muted)]">{label}</span>
        <span className="font-display text-[2.5rem] font-extrabold leading-none tracking-[-0.02em] text-[color:var(--q-ink)]" aria-live="polite">
          <bdi dir="ltr">{value}</bdi> <span className="text-[1.0625rem] font-semibold text-[color:var(--q-muted)]">{unit}</span>
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2" dir="ltr">
        <button type="button" aria-label={`${label} ${copy.less}`} className={round} onClick={() => step(-1)}>
          −
        </button>
        <input
          type="range"
          className="metric-range min-w-0 flex-1"
          min={range.min}
          max={range.max}
          step={1}
          value={value}
          aria-label={label}
          style={{ ["--fill" as string]: `${share * 100}%` }}
          onChange={(e) => onChange(clampTo(Number(e.target.value), range))}
        />
        <button type="button" aria-label={`${label} ${copy.more}`} className={round} onClick={() => step(1)}>
          +
        </button>
      </div>
    </div>
  );
}

/**
 * Height and weight on two sliders, then the BMI (owner, 2026-12-04: "עם צלילים, חווייתי,
 * נוח, קל"). Every step of a slider ticks, higher as the value grows, and the phone taps;
 * the first move rings a soft chime as the BMI card lights up. Website only: the values
 * stay in this browser (lib/funnel/types BodyMetrics).
 */
export default function BodyMetrics({ gender, saved, onContinue }: Props) {
  const copy = COPY.bodyMetrics;
  const female = gender === "female";
  const [height, setHeight] = useState(saved.height_cm ?? (female ? HEIGHT.female : HEIGHT.male));
  const [weight, setWeight] = useState(saved.weight_kg ?? (female ? WEIGHT.female : WEIGHT.male));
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

  return (
    <>
      <StepTitle>{g(gender, copy.title.fem, copy.title.masc)}</StepTitle>
      <Subtitle text={g(gender, copy.subtitle.fem, copy.subtitle.masc)} />
      <div className="mt-4 grid gap-3">
        <MetricSlider label={copy.height} unit={copy.cm} value={height} range={HEIGHT} onChange={change(setHeight, HEIGHT, height)} />
        <MetricSlider label={copy.weight} unit={copy.kg} value={weight} range={WEIGHT} onChange={change(setWeight, WEIGHT, weight)} />
      </div>

      {bmi !== null && band ? (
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
          <p className="mt-2.5 font-display text-[1.125rem] font-bold text-[color:var(--q-ink)]">{copy.bands[band].label}</p>
          <p className="text-[1rem] leading-[1.45] text-[color:var(--q-muted)]">{copy.bands[band].line}</p>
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
