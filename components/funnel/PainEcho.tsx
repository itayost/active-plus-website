import { COPY, g } from "@/lib/funnel/copy";
import { painEcho } from "@/lib/funnel/pain-echo";
import type { Answers } from "@/lib/funnel/types";
import { ContinueButton, StepTitle } from "./parts";

const RADIUS = 66;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The share as a ring, as the plan loader draws its progress. */
function Ring({ pct }: { pct: number }) {
  return (
    <div className="relative mx-auto mt-6 size-[164px]" aria-hidden="true">
      <svg viewBox="0 0 160 160" className="size-full -rotate-90">
        <circle cx="80" cy="80" r={RADIUS} fill="none" stroke="var(--q-tile)" strokeWidth="14" />
        <circle
          cx="80"
          cy="80"
          r={RADIUS}
          fill="none"
          stroke="var(--green)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-[2.75rem] font-extrabold text-[color:var(--q-ink)]">
        {pct}%
      </span>
    </div>
  );
}

function Shield() {
  return (
    <div className="mx-auto mt-6 flex size-[164px] items-center justify-center rounded-full bg-green-wash" aria-hidden="true">
      <svg width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="var(--green-deep)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" />
        <path d="M8.5 12l2.5 2.5 4.5-5" />
      </svg>
    </div>
  );
}

/** After the pain question, half the visitors (lib/funnel/pain-echo): what their answer means. */
export function PainEcho({ answers, onContinue }: { answers: Answers; onContinue: () => void }) {
  const echo = painEcho(answers);
  return (
    <div className="flex flex-1 flex-col text-center">
      <p className="mx-auto mt-2 inline-block rounded-full bg-green-wash px-4 py-1.5 text-[1rem] font-extrabold text-green-deep">{echo.chip}</p>
      {echo.pct !== null ? <Ring pct={echo.pct} /> : <Shield />}
      {echo.areas.length > 0 && (
        <ul className="mt-4 flex flex-wrap justify-center gap-2" aria-label="האזורים שסימנת">
          {echo.areas.map((name) => (
            <li key={name} className="rounded-full bg-[color:var(--q-selected)] px-3.5 py-1 text-[1rem] font-bold text-white">
              {name}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5">
        <StepTitle>
          {echo.pct !== null && <span className="sr-only">{`${echo.pct}% `}</span>}
          {echo.title}
        </StepTitle>
      </div>
      <p className="mx-auto mt-4 max-w-measure text-[1.125rem] font-medium leading-[1.5] text-[color:var(--q-muted)]">{echo.body}</p>
      {echo.source && <p className="mt-3 text-[0.875rem] text-[color:var(--q-muted)]">{echo.source}</p>}
      <ContinueButton pinned label={g(answers.gender, COPY.common.continue.fem, COPY.common.continue.masc)} onClick={onContinue} />
    </div>
  );
}
