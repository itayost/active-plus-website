"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import JourneySteps from "@/components/funnel/JourneySteps";
import Otp from "@/components/funnel/Otp";
import Register from "@/components/funnel/Register";
import WorkoutCta from "@/components/plan/WorkoutCta";
import IphoneSteps from "@/components/payment/IphoneSteps";
import PaymentIncludes from "@/components/payment/PaymentIncludes";
import Button from "@/components/ui/Button";
import { ClipboardIcon, ClockIcon, HeartIcon, MindIcon, MovementIcon, StrengthIcon } from "@/components/ui/icons";
import { loadSession, readPlanInputs } from "@/lib/funnel/storage";
import { trackFunnelEvent } from "@/lib/funnel/track";
import { tapHaptic } from "@/lib/haptics";
import { deviceKind, downloadHref, onAppleMobile, openAppHref, openAppOrStore, storedAppPhone, storedAppSignin } from "@/lib/payment/app-signin";
import { readPaymentGender } from "@/lib/payment/checkout";
import type { GiftWording } from "@/lib/payment/ending-variant";
import { claimGiftAndDownload, giftCopyFor, sendAppLinkToPhone, giftStepLabel, offerHeadingFor, TASTER_COPY, type GiftError, wasExistingAccount } from "@/lib/payment/gift";
import { useGiftWording } from "@/lib/payment/use-ending";

type Props = {
  /** Dev preview only: open on the screen a visitor sees on coming back from the store. */
  previewClaimed?: boolean;
  /** One free taster workout in the app instead of the 7 days (owner, 2026-12-02). */
  taster?: boolean;
};

const GOAL_ICON: Record<string, typeof StrengthIcon> = {
  strength: StrengthIcon,
  weight_loss: HeartIcon,
  energy: HeartIcon,
  cognition: MindIcon,
  flexibility_balance: MovementIcon,
};


/** A real exercise for the way of training the visitor chose; the trainer is the same man in all (owner, 2026-12-02). */
function levelPicture(level: string | undefined): { image: string; alt: string; wide?: boolean } {
  if (level === "chair_only") return { image: "/img/pay/taster/chair.webp", alt: "מאמן בתרגיל בישיבה על כיסא" };
  if (level === "balance_issues") return { image: "/img/pay/taster/support.webp", alt: "מאמן בתרגיל בעמידה עם תמיכה בכיסא" };
  // Young and fit (preview until the app has a matching taster).
  if (level === "advanced") return { image: "/img/pay/taster/adv.webp", alt: "מאמן בשכיבות סמיכה על כיסא ובמכרע בולגרי", wide: true };
  return { image: "/img/pay/taster/standing.webp", alt: "מאמן בתרגיל בעמידה" };
}

/**
 * The 7-day gift (owner, 2026-11-25): one premium screen that fits a phone, no price and no
 * payment anywhere. The gift button claims the 7 days and goes straight to the app's download,
 * carrying the one-time code that opens the app signed in. Back on the site later (an iPhone
 * after the App Store), the same screen offers to open the app.
 */
export default function GiftFlow({ previewClaimed = false, taster = false }: Props) {
  const wordingKnown = useGiftWording();
  const wording = wordingKnown ?? "gift";
  const G = taster ? TASTER_COPY : giftCopyFor(wording);
  const [stage, setStage] = useState<"offer" | "claiming" | "verify" | "claimed" | "iphone" | "desktop">(previewClaimed && !taster ? "claimed" : "offer");
  // Signed out (the sign-in expired, or the page opened in another browser): the phone and its
  // code right here, as the paid checkout does, then the gift is claimed by itself (owner,
  // 2026-11-28: on an iPhone the button only said "צריך לאמת שוב את מספר הטלפון", with no way on).
  const [phoneView, setPhoneView] = useState<{ sub: "phone" | "otp"; phone: string }>({ sub: "phone", phone: "" });
  const [session] = useState(() => loadSession());
  const [error, setError] = useState<GiftError | null>(null);
  // The dev preview shows the back-from-store screen as it looks with a code (a dummy one; it opens nothing).
  const [signinCode, setSigninCode] = useState<string | null>(previewClaimed ? "preview-only-code-preview-only-code-0000000" : null);
  const [name, setName] = useState<string | null>(null);
  const [level, setLevel] = useState<string | undefined>(undefined);
  const [goal, setGoal] = useState("strength");

  useEffect(() => {
    const inputs = readPlanInputs();
    setName(inputs?.firstName ?? null);
    const previewLevel = process.env.NODE_ENV !== "production" ? new URLSearchParams(window.location.search).get("level") : null;
    setLevel(previewLevel ?? inputs?.level ?? undefined);
    const previewGoal = process.env.NODE_ENV !== "production" ? new URLSearchParams(window.location.search).get("goal") : null;
    const chosen = previewGoal ?? inputs?.goal;
    if (chosen && chosen in TASTER_COPY.goalBenefit) setGoal(chosen);
    // Dev preview of the iPhone steps on any browser (never in production).
    if (process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).get("iphone")) setStage("iphone");
    // Dev preview of the computer screen (never in production).
    if (process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).get("desktop")) {
      setLinkState("sent");
      setStage("desktop");
    }
    const kept = storedAppSignin();
    if (kept) {
      setSigninCode(kept.code);
      // Back from the App Store: the iPhone steps again, not the offer.
      if (onAppleMobile()) setStage("iphone");
      // The taster has one screen: its button opens the app (owner, 2026-12-02).
      // The 7 days use the same screen while the two are compared (owner, 2026-12-03).
    }
  }, []);

  const [linkState, setLinkState] = useState<"sending" | "sent" | "limit" | "failed">("sending");
  const sendLink = async () => {
    setLinkState("sending");
    const result = await sendAppLinkToPhone();
    setLinkState(result);
    trackFunnelEvent(session.id, "app_link_sms", { device: "desktop", result });
  };

  const claim = async () => {
    tapHaptic();
    setError(null);
    // Back from the store with the app's code: the same button opens the app.
    if (signinCode) {
      openAppOrStore(signinCode);
      return;
    }
    setStage("claiming");
    const iphone = onAppleMobile();
    const device = deviceKind();
    trackFunnelEvent(session.id, "gift_claim_tap", { device });
    const failed = await claimGiftAndDownload(
      taster,
      !iphone,
      (at) => trackFunnelEvent(session.id, at === "claimed" ? "gift_claimed" : "store_redirect", { device }),
      device === "desktop",
    );
    if (failed === "signed_out") {
      setPhoneView({ sub: "phone", phone: "" });
      setStage("verify");
    } else if (failed) {
      setError(failed);
      setStage("offer");
    } else if (device === "desktop") {
      // A computer has no store: the link goes to the phone they verified (owner, 2026-12-14).
      setStage("desktop");
      void sendLink();
    } else {
      // The store opens over this page: coming back, the button is ready to open the app.
      setSigninCode(storedAppSignin()?.code ?? null);
      setStage(iphone ? "iphone" : "offer");
    }
  };

  // The same page as the plan before it (owner, 2026-11-25: one brand from page to page): the mint
  // wash, the steps, the heading's green name, white pills, tinted tiles and the same big button.
  return (
    <div
      dir="rtl"
      className="flex min-h-[100dvh] justify-center"
      style={{ background: "linear-gradient(180deg, #E4F4EA 0%, #EEF6F8 38%, #F7F9FC 100%)" }}
    >
      <div className="gutter-x flex w-full max-w-[560px] flex-col pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] md:shadow-lift-2">
        <JourneySteps current={stage === "claimed" || stage === "iphone" ? 2 : 1} className={`mb-5 ${wordingKnown === undefined ? "invisible" : ""}`} gift taster={taster} giftStep={giftStepLabel(wording)} />
        {stage === "desktop" ? (
          <DesktopLink state={linkState} onResend={() => void sendLink()} />
        ) : stage === "iphone" ? (
          <IphoneSteps title={taster ? "האימון שלך מחכה באפליקציה" : `${G.claimed.title} ${G.claimed.titleGift}`} signinCode={signinCode} />
        ) : stage === "claimed" ? (
          <Claimed signinCode={signinCode} wording={wording} level={level} />
        ) : stage === "verify" ? (
          <div>
            <p className="mb-4 text-center text-[1.0625rem] font-bold text-ink-soft">{G.verifyLead}</p>
            {phoneView.sub === "phone" ? (
              <Register
                view={{ sub: "phone", phone: phoneView.phone }}
                gender={readPaymentGender()}
                name={name ?? ""}
                onNameChange={() => {}}
                onName={() => {}}
                onCodeSent={(phone) => setPhoneView({ sub: "otp", phone })}
                onBusy={() => {}}
              />
            ) : (
              <Otp
                phone={phoneView.phone}
                answers={session.answers}
                sessionId={session.id}
                onEditPhone={() => setPhoneView((view) => ({ ...view, sub: "phone" }))}
                onComplete={() => void claim()}
                onBusy={() => {}}
              />
            )}
          </div>
        ) : (
          <>
            {/* Both halves of the ending test share one screen, so only the offer differs (owner, 2026-12-03). */}
            <div className={wordingKnown === undefined ? "invisible" : ""}>
              <TasterOffer name={name} level={level} goal={goal} taster={taster} wording={wording} />
            </div>

            <div className="pt-4">
              <WorkoutCta label={stage === "claiming" ? G.claiming : G.cta} onClick={() => void claim()} disabled={stage === "claiming"} track="pay:claim_gift" />
              {error ? (
                <p role="alert" className="mt-3 rounded-2xl bg-white/80 px-4 py-3 text-center text-[1rem] font-medium">
                  {G.errors[error]}
                </p>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The taster's offer (owner, 2026-12-02): a fuller, happier page. A picture the width of the page,
 * and three long lines: the plan, the 10 minutes, and the benefit of the goal the visitor chose.
 */
function TasterOffer({ name, level, goal, taster, wording }: { name: string | null; level?: string; goal: string; taster: boolean; wording: GiftWording }) {
  const G = TASTER_COPY;
  const heading = taster ? TASTER_COPY : offerHeadingFor(wording);
  const photo = levelPicture(level);
  const rows = [
    { Icon: ClipboardIcon, text: G.highlights[0] },
    { Icon: ClockIcon, text: G.highlights[1] },
    { Icon: GOAL_ICON[goal], text: G.goalBenefit[goal] },
  ];
  return (
    <div className="my-auto flex flex-col">
      <h1 id="payment-heading" className="text-center font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
        {name ? <span className="text-[#1F6B3D]">{name},</span> : null} {heading.headingLead}{" "}
        <span className="whitespace-nowrap text-[#1F6B3D]">{heading.headingGift}</span>
      </h1>
      <div className={`relative mx-auto mt-5 overflow-hidden rounded-[28px] shadow-[0_14px_34px_rgb(20_60_40/0.18)] ${photo.wide ? "aspect-[2/1] w-full" : "aspect-square w-[clamp(140px,100dvh_-_572px,280px)]"}`}>
        <Image src={photo.image} alt={photo.alt} fill priority sizes="(max-width: 560px) 100vw, 560px" className="object-cover object-[50%_8%]" />
      </div>
      <ul className="mt-5 grid gap-2.5">
        {rows.map(({ Icon, text }, i) => (
          <li key={text} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 text-[clamp(1rem,4.5vw,1.125rem)] font-bold leading-snug text-ink shadow-[0_4px_14px_rgb(20_60_40/0.07)]">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${i === 2 ? "bg-[#FCEFC9] text-[#9A6A08]" : "bg-[#E3F4E9] text-[#1F6B3D]"}`}>
              <Icon className="h-6 w-6" />
            </span>
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Back from the store (or after the tap): open the app, signed in, straight to the workout. */
/**
 * Back from the store (owner, 2026-12-12: the screen was too empty): what waits in the app, as the
 * four phones of the visitor's own exercises, and three short steps from opening it to every day.
 */
function Claimed({ signinCode, wording, level }: { signinCode: string | null; wording: GiftWording; level?: string }) {
  const G = giftCopyFor(wording);
  const [existing, setExisting] = useState(false);
  const [gender, setGender] = useState<string | undefined>(undefined);
  useEffect(() => {
    setExisting(wasExistingAccount());
    setGender(readPaymentGender());
  }, []);
  const steps = [copyFirstStep(existing), "האימון הראשון כבר מוכן, 10 דקות", "כל יום אימון חדש, מותאם לך"];
  const copy = existing ? { ...G.claimed, ...G.existing } : G.claimed;
  return (
    <div className="flex flex-1 flex-col">
      <h1 className="font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
        {copy.title} <span className="inline-block text-[#1F6B3D]">{copy.titleGift}</span>
      </h1>
      <PaymentIncludes level={level} gender={gender} />
      <ol className="mt-4 grid gap-2">
        {steps.map((text, i) => (
          <li key={text} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 text-[clamp(0.9375rem,4.2vw,1.0625rem)] font-bold leading-snug text-ink shadow-[0_4px_14px_rgb(20_60_40/0.07)]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E3F4E9] font-display text-[1rem] font-extrabold text-[#1F6B3D]">{i + 1}</span>
            {text}
          </li>
        ))}
      </ol>
      <div className="mt-auto pt-5">
        {signinCode ? (
          <Button href={openAppHref(signinCode)} fullPageLoad size="lg" className="min-h-[64px] w-full rounded-[32px] text-[1.25rem]" track="pay:open_app_gift">
            {G.claimed.open}
          </Button>
        ) : null}
        <a
          href={downloadHref(signinCode)}
          className="mt-3 flex min-h-[60px] w-full items-center justify-center rounded-[32px] border-2 border-green-deep bg-white/70 px-5 font-display text-[1.125rem] font-bold text-green-deep"
        >
          {G.claimed.download}
        </a>
      </div>
    </div>
  );
}

/** The first step: a new account opens signed in; an existing one goes straight to its workouts. */
function copyFirstStep(existing: boolean): string {
  return existing ? "פותחים את האפליקציה ונכנסים ישר לאימון" : "פותחים את האפליקציה, בלי טלפון ובלי קוד";
}

/** A computer: the gift is claimed and the download link is on its way to the visitor's phone. */
function DesktopLink({ state, onResend }: { state: "sending" | "sent" | "limit" | "failed"; onResend: () => void }) {
  const [phone, setPhone] = useState<string | null>(null);
  useEffect(() => setPhone(storedAppPhone()), []);
  const line =
    state === "sending"
      ? "שולחים לכם הודעה עם הקישור..."
      : state === "sent"
        ? `שלחנו הודעה עם קישור להורדה${phone ? ` למספר ${phone}` : " לטלפון שלכם"}`
        : state === "limit"
          ? "כבר שלחנו כמה הודעות היום. אפשר לחפש את ההודעה האחרונה בטלפון."
          : "לא הצלחנו לשלוח הודעה כרגע. אפשר לנסות שוב.";
  return (
    <div className="flex flex-1 flex-col">
      <h1 className="font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
        המתנה שלך מחכה <span className="inline-block text-[#1F6B3D]">בטלפון</span>
      </h1>
      <p role="status" className="mt-5 rounded-2xl bg-white px-4 py-4 text-[1.125rem] font-bold leading-snug text-ink shadow-[0_4px_14px_rgb(20_60_40/0.07)]">
        {line}
      </p>
      <ol className="mt-4 grid gap-2">
        {["פותחים את ההודעה בטלפון", "מורידים את האפליקציה", "נכנסים עם אותו מספר טלפון, והאימון הראשון מחכה"].map((text, i) => (
          <li key={text} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 text-[1.0625rem] font-bold leading-snug text-ink shadow-[0_4px_14px_rgb(20_60_40/0.07)]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E3F4E9] font-display text-[1rem] font-extrabold text-[#1F6B3D]">{i + 1}</span>
            {text}
          </li>
        ))}
      </ol>
      <div className="mt-auto pt-5">
        {state === "failed" || state === "sent" ? (
          <button
            type="button"
            onClick={onResend}
            className="flex min-h-[60px] w-full items-center justify-center rounded-[32px] border-2 border-green-deep bg-white/70 px-5 font-display text-[1.125rem] font-bold text-green-deep"
          >
            {state === "failed" ? "לנסות שוב" : "לא הגיע? שליחה חוזרת"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
