import { useEffect, useRef, useState, type ReactElement } from "react";
import { PainEcho } from "./PainEcho";
import { MY_PLAN_PATH } from "@/lib/funnel/constants";
import { COPY, g, type Gendered, type GenderedOption, type IconOption, type Plain } from "@/lib/funnel/copy";
import { ageImage } from "@/lib/funnel/images";
import type { FunnelState } from "@/lib/funnel/machine";
import { toggleMulti } from "@/lib/funnel/multi-answer";
import { toggleBodyArea } from "@/lib/funnel/payload";
import type { Segment } from "@/lib/funnel/time";
import type { QuestionnaireAnswers } from "@/lib/funnel/contract.generated";
import type { Answers, Step } from "@/lib/funnel/types";
import BodyAreas from "./BodyAreas";
import BodyMetrics from "./BodyMetrics";
import GenderEntry from "./GenderEntry";
import LevelPreview from "./LevelPreview";
import { GoalReinforcement, Reinforcement2, Welcome2 } from "./Interstitial";
import MultiOptionList from "./MultiOptionList";
import OptionList, { type Option } from "./OptionList";
import Otp from "./Otp";
import { ContinueButton, FootNote, Lines, StepTitle, Subtitle } from "./parts";
import PhotoChoice from "./PhotoChoice";
import PlanBuilding from "./PlanBuilding";
import Register from "./Register";
import TimeStep from "./TimeStep";
import TrainerStanding from "./TrainerStanding";
import { useGoalsVariant } from "./useGoalsVariant";

/** What a step can ask of the funnel. The funnel owns all state; steps only render it. */
export type StepActions = {
  /** Hold an unconfirmed choice for the current screen. */
  setDraft: (patch: Answers) => void;
  /** Save these answers, then move on. */
  answer: (patch: Answers) => void;
  /** Move on without answering (interstitials, the loader). */
  advance: () => void;
  /** welcome2's start: a fresh session, then the first question. */
  start: () => void;
  setSegment: (segment: Segment) => void;
  showHours: () => void;
  /** register: save the name, then ask for the phone. */
  saveName: (name: string) => void;
  /** The SMS code is on its way to this number: on to otp. */
  codeSent: (phone: string) => void;
  /** otp's "עריכת מספר": back to the phone screen, number kept. */
  editPhone: () => void;
  /** Signed in and merged: the chrome drops back and cancel. */
  complete: () => void;
  /** A code is being sent or checked, or the answers merged: the chrome hides back meanwhile. */
  setBusy: (busy: boolean) => void;
};

type Text = string | Gendered;
type Question = {
  /** A contract answer: the website-only numbers (height, weight) have their own screen. */
  key: keyof QuestionnaireAnswers;
  title: Text;
  subtitle?: Text;
  options: readonly (Plain | GenderedOption | IconOption)[];
  /** The continue button's label; the apps' gendered "המשיכי / המשך" when absent. */
  cta?: Text;
  /** The answer is stored as a one-element array (training_goals). */
  asList?: boolean;
};

const QUESTIONS: Partial<Record<Step, Question>> = {
  desiredFeeling: { key: "desired_feeling", ...COPY.desiredFeeling },
  memoryForgetfulness: { key: "memory_forgetfulness", ...COPY.memoryForgetfulness },
  chairRise: { key: "chair_rise_capability", ...COPY.chairRise },
  challengeArea: { key: "mobility_challenge", ...COPY.challengeArea },
  standingComfort: { key: "standing_stability", ...COPY.standingComfort },
  sedentaryLifestyle: { key: "sedentary_lifestyle", ...COPY.sedentaryLifestyle },
  frequency: { key: "training_frequency_choice", ...COPY.frequency },
};

type Gender = Answers["gender"];
const text = (t: Text, gender: Gender) => (typeof t === "string" ? t : g(gender, t.fem, t.masc));
const optionOf = (o: Plain | GenderedOption | IconOption, gender: Gender): Option => ({
  value: o.value,
  label: "label" in o ? o.label : g(gender, o.fem, o.masc),
  ...("icon" in o ? { icon: o.icon } : {}),
});
const continueLabel = (gender: Gender) => g(gender, COPY.common.continue.fem, COPY.common.continue.masc);

function QuestionStep({
  question,
  state,
  actions,
  trainer = false,
}: {
  question: Question;
  state: FunnelState;
  actions: StepActions;
  /** The trainer stands beside the answers, which then drop their icons (owner, 2026-12-12). */
  trainer?: boolean;
}) {
  const gender = state.answers.gender;
  const standing = trainer && (gender === "female" || gender === "male") ? gender : null;
  const draft = state.draft[question.key];
  // Every answer screen opens with nothing chosen, back or forward (owner, 2026-11-14):
  // only this visit's tap is shown, never the answer saved before.
  const value = Array.isArray(draft) ? draft[0] : draft;
  const options = question.options.map((o) => optionOf(o, gender)).map((o) => (standing ? { ...o, icon: undefined } : o));
  const pick = (v: string) => ({ [question.key]: question.asList ? [v] : v }) as Answers;
  return (
    <>
      <StepTitle>
        <Lines text={text(question.title, gender)} />
      </StepTitle>
      {question.subtitle ? <Subtitle text={text(question.subtitle, gender)} /> : null}
      {standing ? (
        <TrainerStanding gender={standing}>
          <OptionList compact name={question.key} options={options} value={value} onChange={(v) => actions.setDraft(pick(v))} />
        </TrainerStanding>
      ) : (
        <OptionList name={question.key} options={options} value={value} onChange={(v) => actions.setDraft(pick(v))} />
      )}
      <ContinueButton
        pinned
        label={question.cta ? text(question.cta, gender) : continueLabel(gender)}
        disabled={!value}
        onClick={() => value && actions.answer(pick(value))}
      />
    </>
  );
}

type MultiKey = "training_goals" | "daily_challenges" | "training_barriers";
type MultiQuestion = { key: MultiKey; title: Text; subtitle?: Text; options: readonly (Plain | GenderedOption)[] };

/** The goals question takes several answers too (owner, 2026-12-12); its list version is drawn by GoalsStep. */
const GOALS_QUESTION: MultiQuestion = { key: "training_goals", ...COPY.goals };

/** Owner, 2026-12-12: the questions where several answers may be picked. */
const MULTI_QUESTIONS: Partial<Record<Step, MultiQuestion>> = {
  dailyChallenges: { key: "daily_challenges", ...COPY.dailyChallenges },
  trainingBarriers: { key: "training_barriers", ...COPY.trainingBarriers },
};

function MultiQuestionStep({
  question,
  state,
  actions,
  trainer = false,
}: {
  question: MultiQuestion;
  state: FunnelState;
  actions: StepActions;
  /** The standing trainer beside narrower cards (the goals and frequency screens only). */
  trainer?: boolean;
}) {
  const gender = state.answers.gender;
  const selected = state.draft[question.key] ?? [];
  const toggle = (v: string) => actions.setDraft({ [question.key]: toggleMulti(selected, v) } as Answers);
  const options = question.options.map((o) => optionOf(o, gender));
  // Stored in the options' order, whatever order they were tapped in (the apps do the same).
  const ordered = options.map((o) => o.value).filter((v) => selected.includes(v));
  const standing = trainer && (gender === "female" || gender === "male") ? gender : null;
  const list = (
    <MultiOptionList name={question.key} options={options} selected={selected} onToggle={toggle} compact={standing !== null} />
  );
  return (
    <>
      <StepTitle>
        <Lines text={text(question.title, gender)} />
      </StepTitle>
      {question.subtitle ? <Subtitle text={text(question.subtitle, gender)} /> : null}
      {standing ? <TrainerStanding gender={standing}>{list}</TrainerStanding> : list}
      <ContinueButton
        pinned
        label={continueLabel(gender)}
        disabled={ordered.length === 0}
        onClick={() => actions.answer({ [question.key]: ordered } as Answers)}
      />
    </>
  );
}

/** How long the chosen photo stays marked before the next question (photo version only). */
const PHOTO_ADVANCE_MS = 450;

/**
 * The goals question, in the visitor's version (lib/funnel/goals-variant): the
 * list as it was, or four photos where a tap moves on by itself. Until the
 * version is known (the first render) only the screen's frame is drawn.
 */
function GoalsStep({ state, actions }: { state: FunnelState; actions: StepActions }) {
  const variant = useGoalsVariant();
  if (variant === "list") return <MultiQuestionStep question={GOALS_QUESTION} state={state} actions={actions} trainer />;
  if (variant === "photo") return <GoalsPhotoStep actions={actions} />;
  return <div aria-hidden className="min-h-[60vh]" />;
}

function GoalsPhotoStep({ actions }: { actions: StepActions }) {
  const [chosen, setChosen] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const choose = (value: string) => {
    if (chosen) return;
    setChosen(value);
    actions.setDraft({ training_goals: [value] });
    timer.current = setTimeout(() => actions.answer({ training_goals: [value] }), PHOTO_ADVANCE_MS);
  };
  return (
    <>
      <StepTitle>{COPY.goalsPhoto.title}</StepTitle>
      <Subtitle text={COPY.goalsPhoto.subtitle} />
      <PhotoChoice options={COPY.goalsPhoto.options} value={chosen} aspect="portrait" onChoose={choose} />
      <FootNote text={COPY.goalsPhoto.note} />
    </>
  );
}

/** The first page (owner, 2026-12-04): the woman and the man are the gender answer. */
function GenderStep({ state, actions }: { state: FunnelState; actions: StepActions }) {
  return (
    <GenderEntry
      value={state.draft.gender}
      onChoose={(value) => actions.setDraft({ gender: value as Gender })}
      onSettled={(value) => actions.answer({ gender: value as Gender })}
    />
  );
}

function AgeGroupStep({ state, actions }: { state: FunnelState; actions: StepActions }) {
  const options = COPY.ageGroup.options.map((o, i) => ({ value: o.value, label: o.label, image: ageImage(state.answers.gender, o.file, i) }));
  const ageGroup = state.draft.age_group;
  return (
    <>
      <StepTitle>{COPY.ageGroup.title}</StepTitle>
      <Subtitle text={COPY.ageGroup.subtitle} />
      <PhotoChoice
        options={options}
        value={ageGroup}
        aspect="landscape"
        onChoose={(age_group) => actions.setDraft({ age_group })}
        onSettled={(age_group) => actions.answer({ age_group })}
      />
      <FootNote text={COPY.common.trust} lock />
    </>
  );
}

function BodyAreasStep({ state, actions }: { state: FunnelState; actions: StepActions }) {
  const gender = state.answers.gender;
  const selected = state.draft.pain_areas ?? [];
  // Every tap only selects, "no pain" included; the button moves on (owner, 2026-11-10).
  const toggle = (area: string) => actions.setDraft({ pain_areas: toggleBodyArea(selected, area) });
  return (
    <>
      <StepTitle>{COPY.bodyAreas.title}</StepTitle>
      <BodyAreas options={COPY.bodyAreas.options} selected={selected} gender={gender} onToggle={toggle} />
      <ContinueButton
        pinned
        label={continueLabel(gender)}
        disabled={selected.length === 0}
        onClick={() => actions.answer({ pain_areas: selected })}
      />
    </>
  );
}

/** The element for the current step. `sessionId` is the funnel's, read once (Funnel). */
export function renderStep(state: FunnelState, actions: StepActions, sessionId: string): ReactElement {
  const { step, answers } = state;
  const gender = answers.gender;
  if (step === "goals") return <GoalsStep state={state} actions={actions} />;
  const question = QUESTIONS[step];
  // The trainer stands beside two screens only, goals and this one (owner, 2026-12-12: "2-3 at most").
  if (question) return <QuestionStep question={question} state={state} actions={actions} trainer={step === "frequency"} />;
  const multi = MULTI_QUESTIONS[step];
  if (multi) return <MultiQuestionStep question={multi} state={state} actions={actions} />;

  switch (step) {
    case "welcome2":
      return <Welcome2 onContinue={actions.start} />;
    case "gender":
      return <GenderStep state={state} actions={actions} />;
    case "dob":
      return <AgeGroupStep state={state} actions={actions} />;
    case "goalReinforcement":
      return <GoalReinforcement gender={gender} goal={answers.training_goals?.[0]} onContinue={actions.advance} />;
    case "bodyMetrics":
      return (
        <BodyMetrics
          gender={gender}
          ageGroup={answers.age_group}
          saved={{ height_cm: answers.height_cm, weight_kg: answers.weight_kg }}
          onContinue={(metrics) => actions.answer(metrics)}
        />
      );
    case "levelPreview":
      return <LevelPreview answers={answers} onChoose={(level) => actions.answer({ functionality_level: level })} />;
    case "reinforcement2":
      return <Reinforcement2 gender={gender} onContinue={actions.advance} />;
    case "bodyAreas":
      return <BodyAreasStep state={state} actions={actions} />;
    case "painEcho":
      return <PainEcho answers={answers} onContinue={actions.advance} />;
    case "planBuilding":
      return <PlanBuilding answers={answers} gender={gender} onDone={actions.advance} />;
    case "time":
      return (
        <TimeStep
          view={state.time}
          gender={gender}
          saved={undefined}
          draft={state.draft.training_time_of_day}
          onSegment={actions.setSegment}
          onShowHours={actions.showHours}
          onTime={(t) => actions.setDraft({ training_time_of_day: t })}
          onConfirmCustom={(t) => actions.answer({ training_time_of_day: t })}
          onContinue={() => {
            const time = state.draft.training_time_of_day;
            if (time) actions.answer({ training_time_of_day: time });
          }}
        />
      );
    case "otp":
      return (
        <Otp
          phone={state.register.phone}
          answers={answers}
          sessionId={sessionId}
          onEditPhone={actions.editPhone}
          onComplete={(kind) => {
            actions.complete();
            // A new account sees its 28-day plan, then the plans, then the app (pay first);
            // an existing user gets the welcome-back screen and its link instead.
            if (kind === "new") window.location.assign(MY_PLAN_PATH);
          }}
          onBusy={actions.setBusy}
        />
      );
    default:
      // register; payment is its own page and never resumes here (lib/funnel/history).
      return (
        <Register
          view={state.register}
          gender={gender}
          name={state.draft.full_name ?? answers.full_name ?? ""}
          onNameChange={(full_name) => actions.setDraft({ full_name })}
          onName={actions.saveName}
          onCodeSent={actions.codeSent}
          onBusy={actions.setBusy}
        />
      );
  }
}
