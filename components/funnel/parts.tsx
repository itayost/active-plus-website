import type { ReactNode } from "react";
import Button from "@/components/ui/Button";
import { CheckIcon, LockIcon } from "@/components/ui/icons";
import { COPY } from "@/lib/funnel/copy";
import { tapHaptic } from "@/lib/haptics";
import { playNext } from "@/lib/funnel/slider-sound";
import { cn } from "@/lib/utils";

export { LINKISH, LINKISH_DISABLED } from "@/components/ui/linkish";

/** Every step's h1 carries this id: the section is labelled by it and navigation focuses it. */
export const STEP_TITLE_ID = "funnel-step-title";

const NUMBER_RANGE = /(\d+[–-]\d+)/;

/**
 * A numeric range such as "1–2" runs left to right inside Hebrew; left to the
 * bidi algorithm it renders as "2–1". Each range is isolated as LTR.
 */
export function Isolated({ text }: { text: string }) {
  const parts = text.split(NUMBER_RANGE);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <bdi key={i} dir="ltr">
            {part}
          </bdi>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** Copy written with "\n" breaks as deliberate lines (block spans, never <br>). */
export function Lines({ text }: { text: string }) {
  const lines = text.split("\n");
  if (lines.length === 1) return <Isolated text={text} />;
  return (
    <>
      {lines.map((line) => (
        <span key={line} className="block">
          <Isolated text={line} />
        </span>
      ))}
    </>
  );
}

const TITLE_SIZE = {
  question: "text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] leading-[1.15]",
  interstitial: "text-[clamp(2rem,1.4rem+2.2vw,3rem)] leading-[1.08]",
} as const;

export function StepTitle({
  children,
  size = "question",
}: {
  children: ReactNode;
  size?: keyof typeof TITLE_SIZE;
}) {
  return (
    <h1
      id={STEP_TITLE_ID}
      tabIndex={-1}
      className={cn(
        "font-[family-name:var(--funnel-title-font)] font-extrabold tracking-[-0.02em] text-[color:var(--q-ink)] outline-none",
        TITLE_SIZE[size],
        // Questions are centred, as the reference quiz (owner, 2026-12-12).
        size === "question" && "text-center",
      )}
    >
      {children}
    </h1>
  );
}

/** Lead plus the green emphasis span, as the interstitial headlines are set. */
export function AccentTitle({ lead, accent }: { lead: string; accent: string }) {
  return (
    <StepTitle size="interstitial">
      {lead}
      <em className="not-italic text-green-deep">{accent}</em>
    </StepTitle>
  );
}

export function Subtitle({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p className={cn("mx-auto mt-3 max-w-measure text-center text-[1.125rem] font-medium leading-[1.5] text-[color:var(--q-muted)]", className)}>
      <Lines text={text} />
    </p>
  );
}

export function ContinueButton({
  onClick,
  disabled = false,
  label = COPY.common.next,
  type = "button",
  pinned = false,
}: {
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
  /** "submit" inside a form, so Enter in the field sends it too. */
  type?: "button" | "submit";
  /**
   * Pinned to the bottom of the screen, as the apps' footer button is: always in
   * reach, never scrolled away. The question screens opt in; forms keep it under their field.
   */
  pinned?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid gap-3",
        pinned
          ? // A solid footer under a hairline across the whole screen (owner, 2026-12-12), so what
            // stands behind it (the trainer) ends cleanly at the line.
            "sticky bottom-0 z-10 mt-auto bg-[var(--funnel-ground,var(--surface-sunken))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 shadow-[0_0_0_100vmax_var(--funnel-ground,var(--surface-sunken))] [clip-path:inset(0_-100vmax)] before:absolute before:inset-x-[-100vmax] before:top-0 before:h-px before:bg-[color:var(--q-line,transparent)]"
          : "mt-7",
      )}
    >
      <Button size="lg" type={type} className="w-full flex-wrap gap-y-1"
        disabled={disabled}
        onClick={() => {
          tapHaptic();
          playNext();
          onClick?.();
        }}
      >
        {label}
      </Button>
    </div>
  );
}

/** A text field at rest, focused (border shift) and invalid (danger red), per DESIGN.md Inputs. */
export const fieldClass = (invalid: boolean) =>
  cn(
    "min-h-[60px] w-full min-w-0 rounded-field border-2 bg-white px-4 py-3.5 text-lead text-ink caret-blue-deep",
    "placeholder:text-ink-faint transition-colors duration-[var(--dur-fast)] focus:outline-none",
    // An invalid field stays red while focused, so the error is never hidden by the focus colour.
    // The resting border is #7A828D, 3.9:1 on white: a field seniors can see without focus (owner, 2026-11-14).
    invalid ? "border-danger" : "border-[#7A828D] hover:border-ink/60 focus:border-blue-deep",
  );

/** The message under a field: mounted only with text, so role="alert" announces it once. */
export function FieldError({ id, text }: { id: string; text: string }) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="mt-2.5 rounded-field bg-danger/10 px-3.5 py-2.5 font-medium text-danger">
      {text}
    </p>
  );
}

/** The tinted icon tile above the phone and code headings. */
export function StepIcon({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-[18px] bg-blue-wash text-blue-deep [&_svg]:h-7 [&_svg]:w-7"
    >
      {children}
    </span>
  );
}

export function FootNote({ text, lock = false }: { text: string; lock?: boolean }) {
  return (
    <p className="mt-5 flex items-center justify-center gap-2 text-center text-ink-soft">
      {lock ? <LockIcon className="h-5 w-5 shrink-0" /> : null}
      {text}
    </p>
  );
}

/** The circular (or, for chips, rounded-square) check every choice card carries. */
export function Tick({
  on,
  shape = "round",
  tone = "blue",
  pop = false,
  small = false,
}: {
  on: boolean;
  /** 24px, for the narrow cards beside the standing trainer. */
  small?: boolean;
  shape?: "round" | "square";
  tone?: "blue" | "green";
  /** Just picked: the check springs in once. */
  pop?: boolean;
}) {
  const filled = tone === "green" ? "border-green-deep bg-green-deep" : "border-[color:var(--q-selected)] bg-[color:var(--q-selected)]";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center border-2 text-white",
        shape === "round" ? (small ? "h-6 w-6 rounded-pill" : "h-8 w-8 rounded-pill") : "h-7 w-7 rounded-[9px]",
        on ? filled : "border-ink/15 bg-surface",
        on && pop && "funnel-tick",
      )}
    >
      <CheckIcon className={cn("h-[18px] w-[18px]", on ? "opacity-100" : "opacity-0")} />
    </span>
  );
}

/** A choice card at rest and selected; shared by the radio cards and the body-area toggles. */
export const choiceCard = (on: boolean) =>
  cn(
    "flex min-h-[72px] w-full items-center gap-4 rounded-[var(--q-radius)] border-2 bg-[color:var(--q-card)] px-5 py-4 text-start text-[color:var(--q-ink)] shadow-[var(--q-shadow)]",
    "transition-[border-color,background-color,transform] duration-[var(--dur-fast)] ease-out-expo active:scale-[0.99]",
    "max-[420px]:gap-3 max-[420px]:px-4 max-[420px]:py-[0.9rem]",
    on
      ? "border-[color:var(--q-selected)] forced-colors:outline forced-colors:outline-[3px] forced-colors:outline-[Highlight]"
      : "border-[color:var(--q-line,transparent)] hover:border-ink/20",
  );

export const CHOICE_LABEL = "min-w-0 flex-1 font-display text-[1.25rem] font-bold leading-[1.3] [overflow-wrap:anywhere]";
