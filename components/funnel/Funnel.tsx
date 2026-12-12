"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { advance, canGoBack, codeSent, initialState, restore, showHours, showPhone, type FunnelState } from "@/lib/funnel/machine";
import { VIEW_EVENT, answerEventData, type ActionEvent, type FunnelEventName } from "@/lib/funnel/events";
import { cleanOffBranch, firstStep, indicator } from "@/lib/funnel/routing";
import { loadSession, loadStep, resetSession, restorePendingPayment, saveAnswers, saveStep } from "@/lib/funnel/storage";
import { canResumeHere, canJumpToPayment, markJumpToPayment } from "@/lib/funnel/entry";
import type { Segment } from "@/lib/funnel/time";
import { audienceFields } from "@/lib/analytics/ad-source";
import { trackFunnelEvent } from "@/lib/funnel/track";
import type { Answers, Step } from "@/lib/funnel/types";
import FunnelChrome from "./FunnelChrome";
import { STEP_TITLE_ID } from "./parts";
import { isPressable, tapHaptic } from "@/lib/haptics";
import { unlockAudio } from "@/lib/funnel/slider-sound";
import { renderStep, type StepActions } from "./steps";
import { useBrowserBack } from "./useBrowserBack";
import { usePreloadImages } from "./usePreloadImages";
import { drawEntryVariant, entryState, type EntryGender } from "@/lib/funnel/entry-gender";
import EntryWelcome from "./EntryWelcome";

/** The continue taps the app reports as their own events, by the step they leave. */
const CONTINUE_EVENT: Partial<Record<Step, ActionEvent>> = {
  goalReinforcement: "goal_reinforcement_continue",
  levelPreview: "level_preview_continue",
  reinforcement2: "reinforcement2_continue",
  painEcho: "pain_echo_continue",
  planBuilding: "plan_build_complete",
};

/** The screens whose photo fills the screen, with the top row drawn over it. */
const PHOTO_STEPS: ReadonlySet<Step> = new Set(["welcome2", "gender", "goalReinforcement", "reinforcement2"]);

/**
 * The questionnaire's state owner. It holds the step, the back history and
 * the answers, persists them through lib/funnel/storage, and hands each step
 * its slice of state and the actions it may take. Steps are presentational.
 *
 * The server renders welcome2 (the entry screen); on mount the saved session (if any) replaces it
 * (lib/funnel/resume-script hides welcome2 from a returning visitor until then),
 * and the root gets data-ready.
 */
export default function Funnel({ entryGender }: { entryGender?: EntryGender } = {}) {
  // An ad link (/questionnaire/women, /men) opens on the age question with the gender answered.
  const startState = useCallback(() => (entryGender ? entryState(entryGender) : initialState()), [entryGender]);
  const [state, setState] = useState<FunnelState>(startState);
  // The ad links' test: half see a welcome screen first. Unknown (null) until drawn on mount, so the
  // age question is not flashed to someone about to see the welcome screen.
  const [intro, setIntro] = useState<boolean | null>(entryGender ? null : false);
  // Counts navigations, so focus moves to the new heading on every move but not on the first paint.
  const [moves, setMoves] = useState(0);
  // The step the saved session restored to; null until the restore has run.
  const [restored, setRestored] = useState<Step | null>(null);
  // The id every event and the merge carry. Read from storage once (on restore and on welcome2's
  // start): with storage blocked each read mints a new id, and another tab may replace the stored one.
  const [sessionId, setSessionId] = useState("");
  // Signed in and merged: nothing to go back to, and cancelling no longer applies.
  const [complete, setComplete] = useState(false);
  // A code is being sent or checked, or the answers merged: back would strand that work.
  const [busy, setBusy] = useState(false);
  // Which way the last move went, so the new screen slides in from the side it came from; null before any move.
  const [enter, setEnter] = useState<"forward" | "back" | null>(null);

  /**
   * Shows a screen and saves where the visitor is; the browser history is the caller's business.
   * Only go() moves forward: every other caller (the browser's back, the back arrow) goes back.
   */
  const show = useCallback((next: FunnelState, direction: "forward" | "back" = "back") => {
    setState(next);
    saveStep(next.step);
    setMoves((n) => n + 1);
    setEnter(direction);
  }, []);

  const browser = useBrowserBack({ state, blocked: busy || complete || state.step === "planBuilding", show });

  // `browser` is stable (its callbacks have stable deps), so this runs once.
  useEffect(() => {
    // Reached the payment page before and left: back to it, wherever they came in (owner, 2026-11-21),
    // but never on the browser's back, or a visitor could not leave the payment page (owner, 2026-11-24).
    if (canJumpToPayment() && restorePendingPayment()) {
      markJumpToPayment();
      window.location.replace("/payment");
      return;
    }
    // A new entry starts a fresh session on the first question (what "מתחילים!" on the
    // old entry screen did); only a reload or a return in the same visit resumes.
    // An ad link resumes only a step actually saved: with none, restore() would fall back to the
    // gender page the link exists to skip (a second visit in the same tab, or a reload on arrival).
    const resume = canResumeHere() && (!entryGender || loadStep() !== null);
    if (!resume) resetSession();
    const { id, answers } = loadSession();
    const next = resume ? restore(loadStep(), answers) : startState();
    // Still sent on a new entry, now meaning "entered the questionnaire": the office's
    // reports count entries (and entries per ad) by it.
    if (!resume) trackFunnelEvent(id, "welcome2_view");
    // The ad link's gender is saved and reported as the gender answer, marked as given by the link.
    if (!resume && entryGender) {
      saveAnswers(next.answers);
      trackFunnelEvent(id, "questionnaire_answer", { ...answerEventData("gender", { gender: entryGender }), gender: entryGender, entry_link: "1" });
    }
    setIntro(!resume && entryGender ? drawEntryVariant() === "welcome" : false);
    setSessionId(id);
    setState(next);
    setRestored(next.step);
    browser.tag();
  }, [browser, startState, entryGender]);

  // Runs after the restored step has rendered: lift the pre-hydration hide
  // (even when the restore landed on welcome2), and put a returning visitor
  // on their step's heading.
  useEffect(() => {
    if (restored === null) return;
    delete document.documentElement.dataset.funnelResume;
    if (restored !== initialState().step) document.getElementById(STEP_TITLE_ID)?.focus({ preventScroll: true });
  }, [restored]);

  // The next screens' photos load while this one is read (after the restore, so a returning visitor warms their own step's next).
  usePreloadImages(state.step, state.answers, restored !== null);

  // The age group and gender ride on each event once answered (our own report by age, never GTM).
  const answersRef = useRef(state.answers);
  useEffect(() => {
    answersRef.current = state.answers;
  }, [state.answers]);
  const track = useCallback(
    (event: FunnelEventName, data?: Record<string, unknown>) => {
      if (!sessionId) return;
      const merged = { ...audienceFields(answersRef.current), ...data };
      trackFunnelEvent(sessionId, event, Object.keys(merged).length > 0 ? merged : undefined);
    },
    [sessionId],
  );

  // One view event per visit to a step. The ref survives React's dev double-run of effects, and
  // sub-screens of one step (time, register) change `state.step` not at all, so they do not repeat.
  const viewed = useRef<Step | null>(null);
  useEffect(() => {
    if (restored === null || intro !== false || viewed.current === state.step) return;
    viewed.current = state.step;
    track(VIEW_EVENT[state.step]);
  }, [restored, intro, state.step, track]);

  useEffect(() => {
    if (moves === 0) return;
    document.getElementById(STEP_TITLE_ID)?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [moves]);

  /** A forward move: the browser gets an entry for it when it adds a back. */
  const go = useCallback(
    (next: FunnelState) => {
      browser.forward(state, next);
      show(next, "forward");
    },
    [state, browser, show],
  );

  const actions = useMemo<StepActions>(
    () => ({
      setDraft: (patch: Answers) => setState((s) => ({ ...s, draft: { ...s.draft, ...patch } })),
      answer: (patch: Answers) => {
        track("questionnaire_answer", answerEventData(state.step, patch));
        const answers = cleanOffBranch({ ...state.answers, ...patch });
        saveAnswers(answers);
        go(advance(state, answers));
      },
      advance: () => {
        const event = CONTINUE_EVENT[state.step];
        if (event) track(event);
        go(advance(state));
      },
      start: () => {
        track("welcome2_continue"); // under the session that is about to be replaced
        resetSession();
        setSessionId(loadSession().id); // mints the new session id, read once
        go(advance({ ...initialState() }));
      },
      setSegment: (segment: Segment) => setState((s) => ({ ...s, time: { ...s.time, segment } })),
      showHours: () => {
        if (state.time.segment) go(showHours(state, state.time.segment));
      },
      saveName: (name: string) => {
        const answers = cleanOffBranch({ ...state.answers, full_name: name });
        saveAnswers(answers);
        track("register_name_submit");
        go(showPhone({ ...state, answers }));
      },
      codeSent: (phone: string) => {
        track("register_submit");
        go(codeSent(state, phone));
      },
      editPhone: () => {
        track("otp_edit_phone_tap");
        browser.goBack(state);
      },
      complete: () => setComplete(true),
      setBusy,
    }),
    [state, go, track, browser],
  );

  const onBack = useCallback(() => browser.goBack(state), [state, browser]);

  const continueIntro = useCallback(() => {
    track("welcome2_continue");
    setIntro(false);
    setMoves((n) => n + 1);
    setEnter("forward");
  }, [track]);

  const { step } = state;
  const photo = PHOTO_STEPS.has(step);
  const chrome = (
    <FunnelChrome
      bar={indicator(step, state.answers)}
      canGoBack={!complete && !busy && canGoBack(state)}
      showCancel={step === firstStep()}
      bare={step === "planBuilding" || complete}
      overPhoto={photo}
      register={step === "register" ? state.register.sub : null}
      onBack={onBack}
    />
  );
  // An ad link before its path is drawn (one frame), and the welcome screen half of them see.
  if (entryGender && intro !== false) {
    return (
      <div data-funnel-root="" className="flex min-h-[100dvh] justify-center bg-[var(--entry-ground)]" onClickCapture={(e) => isPressable(e.target) && tapHaptic()}>
        <div className="relative flex w-full max-w-[560px] flex-col md:shadow-lift-2">
          {intro && (
            <section aria-labelledby={STEP_TITLE_ID} data-step="entryWelcome" className="flex flex-1 flex-col">
              <EntryWelcome gender={entryGender} onContinue={continueIntro} />
            </section>
          )}
        </div>
      </div>
    );
  }

  /*
    Full screen on every device, like the apps: no site header or footer
    (SiteChrome), one column the width of a large phone, centred on desktop,
    filling the viewport's height so the continue button sits at the bottom.
  */
  return (
    <div
      data-funnel-root=""
      data-ready={restored === null ? undefined : ""}
      className="flex min-h-[100dvh] justify-center bg-[var(--funnel-ground)]"
      // A light tap on every press in the questionnaire, back and cancel included (owner, 2026-11-14).
      onClickCapture={(e) => {
        if (isPressable(e.target)) tapHaptic();
        // Every tap keeps the rulers' click sound open (lib/funnel/slider-sound).
        unlockAudio();
      }}
      onTouchEndCapture={unlockAudio}
    >
      <div className="relative flex w-full max-w-[560px] flex-col overflow-x-clip bg-[var(--funnel-ground)] md:shadow-lift-2">
        {step === "planBuilding" ? (
          // No back or cancel here, so no empty row either: the loader fits one screen (owner, 2026-11-15).
          <div className="pt-[max(0.5rem,env(safe-area-inset-top))]" />
        ) : photo ? (
          <div className="absolute inset-x-0 top-0 z-20 px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">{chrome}</div>
        ) : (
          <div className="px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">{chrome}</div>
        )}
        <section
          key={`${step}-${state.time.sub}-${state.register.sub}`}
          aria-labelledby={STEP_TITLE_ID}
          data-step={step}
          // No slide on the first paint: welcome2 (or a restored step) is simply there.
          data-enter={enter ?? undefined}
          className={photo ? "flex flex-1 flex-col" : "gutter-x flex flex-1 flex-col pt-4"}
        >
          {renderStep(state, actions, sessionId)}
        </section>
      </div>
    </div>
  );
}
