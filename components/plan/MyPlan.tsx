"use client";

import { useEffect, useState } from "react";
import JourneySteps from "@/components/funnel/JourneySteps";
import WorkoutCta from "@/components/plan/WorkoutCta";
import Button from "@/components/ui/Button";
import { LockIcon } from "@/components/ui/icons";
import { PAYMENT_PATH } from "@/lib/funnel/constants";
import { giftCopyFor, giftStepLabel } from "@/lib/payment/gift";
import { useGiftWording, useTasterEnding } from "@/lib/payment/use-ending";
import { readPlanInputs, restorePendingPayment, type PlanInputs } from "@/lib/funnel/storage";
import { isPressable, tapHaptic } from "@/lib/haptics";
import { curve, curveAt, PLAN_DAYS, PLAN_LINES, smoothPath, targetDate } from "@/lib/plan/twenty-eight";

/** Straight to the plans (owner, 2026-11-16, second word: pay before the product, then the app). A document load. */
const toPlans = () => window.location.assign(PAYMENT_PATH);

/**
 * "התוכנית שלך מוכנה!" (owner, 2026-11-15): the visitor's name, the expected progress
 * toward the goal by a date 28 days away, then
 * the plans; the first workout is in the app, after payment (owner, 2026-11-16).
 */
export default function MyPlan({ gift = false, taster: tasterGiven = false, preview = false }: { gift?: boolean; taster?: boolean; preview?: boolean }) {
  const ending = useTasterEnding(tasterGiven, preview);
  const taster = ending ?? tasterGiven;
  const wording = useGiftWording();
  // Read after mount: sessionStorage does not exist on the server.
  const [inputs, setInputs] = useState<PlanInputs | null | undefined>(undefined);
  const [date, setDate] = useState("");
  const [shortDate, setShortDate] = useState("");
  useEffect(() => {
    const now = new Date();
    // Left the payment page earlier: what it was handed comes back from storage first.
    restorePendingPayment();
    const read = readPlanInputs();
    // Opened without the questionnaire (a shared link, an old tab): start at its first page
    // (owner, 2026-11-21).
    if (read === null) {
      window.location.replace("/questionnaire");
      return;
    }
    setInputs(read);
    setDate(targetDate(now));
    setShortDate(targetDate(now, true));
  }, []);
  const name = inputs === undefined ? undefined : (inputs?.firstName ?? null);

  return (
    <div
      dir="rtl"
      className="flex min-h-[100dvh] justify-center"
      // A soft mint wash at the top that settles into the page's light grey.
      style={{ background: "linear-gradient(180deg, #E4F4EA 0%, #EEF6F8 38%, #F7F9FC 100%)" }}
      onClickCapture={(e) => {
        if (isPressable(e.target)) tapHaptic();
      }}
    >
      <div className="gutter-x flex w-full max-w-[560px] flex-col pt-[max(2rem,env(safe-area-inset-top))] md:shadow-lift-2">
        <JourneySteps current={0} className="mb-5" gift={gift} taster={taster} giftStep={giftStepLabel(wording ?? "gift")} />
        <h1 className="font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
          {name === undefined ? (
            "\u00A0"
          ) : name ? (
            <>
              <span className="text-[#1F6B3D]">{name},</span> התוכנית שלך מוכנה!
            </>
          ) : (
            "התוכנית שלך מוכנה!"
          )}
        </h1>

        {/* A date to look forward to, as the leading funnels end their forecast (owner, 2026-12-02:
            no list of goals, only where the plan takes you and by when). */}
        <p className="mt-4 text-[1.0625rem] font-bold text-ink-soft">
          הצפי להגיע ליעד שלך
          <span className="mt-1 flex min-h-[2.5rem] items-center gap-2 font-display text-[1.875rem] font-extrabold leading-tight text-[#1F6B3D]">
            <CalendarIcon />
            {date ? `עד ${date}` : "\u00A0"}
          </span>
        </p>

        <ProgressChart date={date} shortDate={shortDate} />

        <div className={`pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 ${gift ? "mt-auto" : ""} ${ending === undefined || wording === undefined ? "invisible" : ""}`}>
          {gift ? (
            <WorkoutCta onClick={toPlans} label={taster ? "לאימון שלי" : giftCopyFor(wording ?? "gift").cta} />
          ) : (
            <>
              <Button size="lg" className="min-h-[64px] w-full rounded-[32px] text-[1.25rem]" onClick={toPlans}>
                לבחירת המסלול שלי
              </Button>
              <p className="mt-3 flex items-center justify-center gap-2 text-[0.9375rem] font-bold text-ink-soft">
                <LockIcon className="h-4 w-4 shrink-0" />
                תשלום מאובטח · אפשר לבטל בכל עת
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const W = 320;
const H = 262;
const PLOT = { left: 12, right: 16, top: 52, bottom: 34 };
const PW = W - PLOT.left - PLOT.right;
const PH = H - PLOT.top - PLOT.bottom;
const TICKS = [0, 7, 14, 21, 28] as const;

/**
 * The expected progress, drawn as a plain line chart: a light grid, the day axis,
 * one wavy line per box above it in the box's colour (progress rises with small ups
 * and downs, the owner's pick), a faint area under the top one, a point at each week
 * and the end of each line marked. No values on the y axis: it illustrates, it does not promise.
 * Time runs left to right, as on any chart; the labels are Hebrew.
 */
function ProgressChart({ date, shortDate }: { date: string; shortDate: string }) {
  const series = PLAN_LINES.map((line, i) => {
    const points = i === 0 ? curve(0, 0.86, 0) : curve(0.04, 0.7, 1.6);
    // Rounded, so the server's and the browser's numbers match to the last digit (hydration).
    const round = (n: number) => Math.round(n * 10) / 10;
    const at = (day: number) => ({ x: round((day / PLAN_DAYS) * PW), y: round((1 - curveAt(points, day)) * PH) });
    return { ...line, d: smoothPath(points, PW, PH), weeks: [7, 14, 21].map(at), start: at(0), end: at(PLAN_DAYS) };
  });
  return (
    <figure className="mt-4 rounded-2xl bg-white px-4 pb-3 pt-4 shadow-[0_12px_32px_rgb(20_60_40/0.10)]">
      <figcaption className="font-display text-[1.25rem] font-extrabold text-ink">התוכנית שלך ל-28 יום</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 w-full"
        role="img"
        aria-label={`${PLAN_LINES[0].label}: עלייה לאורך ${PLAN_DAYS} הימים`}
        direction="ltr"
      >
        <defs>
          {series.map((s, i) => (
            <linearGradient key={`fill-${s.label}`} id={`plan-fill-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={s.color} stopOpacity={i === 0 ? 0.18 : 0.1} />
              <stop offset="1" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
          {/* Each line brightens as it rises: light at today, full colour at the goal. */}
          {series.map((s, i) => (
            <linearGradient key={`stroke-${s.label}`} id={`plan-stroke-${i}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={s.light} />
              <stop offset="1" stopColor={s.color} />
            </linearGradient>
          ))}
        </defs>
        <g transform={`translate(${PLOT.left} ${PLOT.top})`}>
          {[0, 0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={0} x2={PW} y1={f * PH} y2={f * PH} stroke="#EEF0F3" />
          ))}
          <line x1={0} x2={PW} y1={PH} y2={PH} stroke="#D5D9DF" />
          {TICKS.map((day) => (
            <g key={day} transform={`translate(${(day / PLAN_DAYS) * PW} ${PH})`}>
              <line y2={4} stroke="#D5D9DF" />
              <text y={20} fontSize="12" fill="#5b6470" textAnchor={day === 0 ? "start" : day === PLAN_DAYS ? "end" : "middle"}>
                {day === 0 ? "היום" : day === PLAN_DAYS && shortDate ? shortDate : `יום ${day}`}
              </text>
            </g>
          ))}
          {series.map((s, i) => (
            <path key={`${s.label}-area`} d={`${s.d} L${PW} ${PH} L0 ${PH} Z`} fill={`url(#plan-fill-${i})`} className="plan-fade" />
          ))}
          {series.map((s, i) => (
            <path key={s.label} d={s.d} fill="none" stroke={`url(#plan-stroke-${i})`} strokeWidth="3.5" strokeLinecap="round" className="plan-draw" pathLength={1} />
          ))}
          {series.flatMap((s) =>
            s.weeks.map((p) => <circle key={`${s.label}-${p.x}`} cx={p.x} cy={p.y} r="4" fill="#fff" stroke={s.color} strokeWidth="2" className="plan-fade" />),
          )}
          {series.map((s) => (
            <circle key={`${s.label}-halo`} cx={s.end.x} cy={s.end.y} r="11" fill={s.color} opacity="0.18" className="plan-fade" />
          ))}
          {series.map((s) => (
            <circle key={`${s.label}-end`} cx={s.end.x} cy={s.end.y} r="6" fill={s.color} stroke="#fff" strokeWidth="2" className="plan-fade" />
          ))}
          {/* Where the visitor is now, and the day to look forward to. */}
          <circle cx={series[0].start.x} cy={series[0].start.y} r="6" fill="#fff" stroke={series[0].color} strokeWidth="3" />
          {date ? (
            <g className="plan-fade">
              <path d={`M${PW - 7} ${series[0].end.y - 21} l7 8 l5 -8 z`} fill="#1F6B3D" />
              <rect x={PW - 112} y={series[0].end.y - 61} width="124" height="41" rx="12" fill="#1F6B3D" />
              <text x={PW - 50} y={series[0].end.y - 44} fontSize="11.5" fill="#D6F0E0" textAnchor="middle" direction="rtl">היעד שלך</text>
              <text x={PW - 50} y={series[0].end.y - 28} fontSize="14.5" fontWeight="800" fill="#fff" textAnchor="middle" direction="rtl">{date}</text>
            </g>
          ) : null}
        </g>
      </svg>
      <p className="mt-1 text-[0.875rem] text-ink-faint">הגרף להמחשה. הקצב אישי.</p>
    </figure>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0 text-[#2E9E5B]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}
