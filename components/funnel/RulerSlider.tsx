"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

type Props = {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
};

/** One whole number per 14px: wide enough to land on any value with a finger. */
const STEP_PX = 14;

/**
 * A ruler that slides under a fixed green needle (owner, 2026-12-04: no plus or minus, only a
 * finger along the ruler, easy and smooth). It is a native horizontal scroller, so a flick
 * keeps gliding with the phone's own momentum, and scroll snapping lands it on a whole
 * number. The whole card is the touch area; a mouse can drag it too, and the arrow keys move
 * it one at a time (role="slider").
 */
export default function RulerSlider({ label, unit, value, min, max, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef(value);
  const drag = useRef<{ x: number; left: number } | null>(null);

  const positionOf = (v: number) => (v - min) * STEP_PX;

  // Opens on the value it was given, with no animation.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = positionOf(value);
    // Only on mount: afterwards the scroller drives the value, not the other way round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const read = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const next = Math.min(max, Math.max(min, Math.round(el.scrollLeft / STEP_PX) + min));
    if (next !== last.current) {
      last.current = next;
      onChange(next);
    }
  }, [min, max, onChange]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.addEventListener("scroll", read, { passive: true });
    return () => el.removeEventListener("scroll", read);
  }, [read]);

  const nudge = (delta: number) => {
    const el = ref.current;
    const next = Math.min(max, Math.max(min, last.current + delta));
    if (el) el.scrollTo({ left: positionOf(next), behavior: "smooth" });
  };

  const ticks = [];
  for (let v = min; v <= max; v++) {
    const major = v % 10 === 0;
    const mid = v % 5 === 0;
    ticks.push(
      <span key={v} className="relative flex h-full shrink-0 snap-center flex-col items-center justify-end" style={{ width: STEP_PX }}>
        {major ? (
          <span className="absolute top-0 text-[0.8125rem] font-semibold tabular-nums text-[color:var(--q-muted)]">{v}</span>
        ) : null}
        <i
          className="block w-[2px] rounded-full bg-[color:var(--q-ink)]"
          style={{ height: major ? 26 : mid ? 18 : 11, opacity: major ? 0.6 : mid ? 0.4 : 0.22 }}
        />
      </span>,
    );
  }

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-[var(--q-radius)] bg-[color:var(--q-card)] pb-2 pt-3 shadow-[var(--q-shadow)]">
      <div className="flex items-baseline justify-between px-4">
        <span className="text-[1.0625rem] font-semibold text-[color:var(--q-muted)]">{label}</span>
        <span className="font-display text-[2.5rem] font-extrabold leading-none tracking-[-0.02em] text-[color:var(--q-ink)]" aria-live="polite">
          <bdi dir="ltr">{value}</bdi> <span className="text-[1.0625rem] font-semibold text-[color:var(--q-muted)]">{unit}</span>
        </span>
      </div>
      <div className="relative mt-2 w-full min-w-0" dir="ltr">
        <div
          ref={ref}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={`${value} ${unit}`}
          className="ruler-scroller flex h-[64px] w-full min-w-0 cursor-grab snap-x snap-mandatory overflow-x-scroll overscroll-x-contain outline-none focus-visible:ring-[3px] focus-visible:ring-[color:var(--blue-deep)] active:cursor-grabbing"
          style={{ paddingInline: `calc(50% - ${STEP_PX / 2}px)` }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              e.preventDefault();
              nudge(1);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              e.preventDefault();
              nudge(-1);
            }
          }}
          onPointerDown={(e) => {
            // Touch scrolls natively (with momentum); a mouse gets the same drag by hand.
            if (e.pointerType !== "mouse" || !ref.current) return;
            drag.current = { x: e.clientX, left: ref.current.scrollLeft };
            ref.current.setPointerCapture(e.pointerId);
            ref.current.style.scrollSnapType = "none";
          }}
          onPointerMove={(e) => {
            if (!drag.current || !ref.current) return;
            ref.current.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
          }}
          onPointerUp={() => {
            if (!drag.current || !ref.current) return;
            drag.current = null;
            ref.current.style.scrollSnapType = "";
            ref.current.scrollTo({ left: positionOf(last.current), behavior: "smooth" });
          }}
        >
          {ticks}
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 h-[46px] w-[6px] -translate-x-1/2 rounded-full bg-green shadow-[0_0_0_4px_rgb(46_158_91/0.18)]"
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[color:var(--q-card)] to-transparent" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[color:var(--q-card)] to-transparent" />
      </div>
    </div>
  );
}
