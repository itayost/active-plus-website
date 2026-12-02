"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import JourneySteps from "@/components/funnel/JourneySteps";
import Otp from "@/components/funnel/Otp";
import Register from "@/components/funnel/Register";
import WorkoutCta from "@/components/plan/WorkoutCta";
import Button from "@/components/ui/Button";
import { CheckIcon, ClipboardIcon, ClockIcon, GiftIcon, HeartIcon, MindIcon, MovementIcon, StrengthIcon } from "@/components/ui/icons";
import { loadSession, readPlanInputs } from "@/lib/funnel/storage";
import { tapHaptic } from "@/lib/haptics";
import { downloadHref, openAppHref, storedAppSignin } from "@/lib/payment/app-signin";
import { readPaymentGender } from "@/lib/payment/checkout";
import { claimGiftAndDownload, GIFT_COPY, TASTER_COPY, type GiftError, wasExistingAccount } from "@/lib/payment/gift";
import { paymentPicture } from "./PaymentIncludes";

type Props = {
  /** Dev preview only: open on the screen a visitor sees on coming back from the store. */
  previewClaimed?: boolean;
  /** One free taster workout in the app instead of the 7 days (owner, 2026-12-02). */
  taster?: boolean;
};

const GOAL_ICON: Record<string, typeof StrengthIcon> = {
  strength: StrengthIcon,
  weight_loss: HeartIcon,
  cognition: MindIcon,
  flexibility_balance: MovementIcon,
};

const HIGHLIGHT_ORDER = [0, 1, 2, 3] as const;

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
  const G = taster ? TASTER_COPY : GIFT_COPY;
  const [stage, setStage] = useState<"offer" | "claiming" | "verify" | "claimed">(previewClaimed ? "claimed" : "offer");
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
  const [picture, setPicture] = useState(paymentPicture(undefined, undefined));

  useEffect(() => {
    const inputs = readPlanInputs();
    setName(inputs?.firstName ?? null);
    const previewLevel = process.env.NODE_ENV !== "production" ? new URLSearchParams(window.location.search).get("level") : null;
    setLevel(previewLevel ?? inputs?.level ?? undefined);
    const previewGoal = process.env.NODE_ENV !== "production" ? new URLSearchParams(window.location.search).get("goal") : null;
    const chosen = previewGoal ?? inputs?.goal;
    if (chosen && chosen in TASTER_COPY.goalBenefit) setGoal(chosen);
    setPicture(paymentPicture(inputs?.level, readPaymentGender()));
    const kept = storedAppSignin();
    if (kept) {
      setSigninCode(kept.code);
      setStage("claimed");
    }
  }, []);

  const claim = async () => {
    tapHaptic();
    setError(null);
    setStage("claiming");
    const failed = await claimGiftAndDownload(taster);
    if (failed === "signed_out") {
      setPhoneView({ sub: "phone", phone: "" });
      setStage("verify");
    } else if (failed) {
      setError(failed);
      setStage("offer");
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
        <JourneySteps current={stage === "claimed" ? 2 : 1} className="mb-5" gift taster={taster} />
        {stage === "claimed" ? (
          <Claimed signinCode={signinCode} taster={taster} level={level} />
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
            {taster ? (
              <TasterOffer name={name} level={level} goal={goal} />
            ) : (
            /* Centred in the space above the button, so the screen never looks empty (owner, 2026-12-01). */
            <div className="my-auto flex flex-col pt-2">
            <h1 id="payment-heading" className="text-center font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
              {name ? <span className="text-[#1F6B3D]">{name},</span> : null} {name ? G.headingLead : G.headingLeadPlain}{" "}
              <span className="whitespace-nowrap">{G.headingGift}</span>
            </h1>

            <div className={`mx-auto mt-6 w-[min(100%,330px,max(180px,calc((100dvh_-_460px)*1.22)))] overflow-hidden rounded-3xl shadow-[0_10px_28px_rgb(0_0_0/0.10)]`}>
              <div className="relative aspect-[27/22] w-full">
                <Image src={picture.image} alt={picture.alt} fill priority sizes="330px" className="object-cover" />
              </div>
            </div>

            {/* One quiet colour for what is inside (owner, 2026-11-25: too many colours made it hard to see
                what to tap): the gold button is the only colour that calls. */}
            <ul className="mx-auto mt-7 grid w-fit grid-cols-2 gap-x-7 gap-y-4">
              {HIGHLIGHT_ORDER.map((i) => GIFT_COPY.highlights[i]).map((text) => (
                <li key={text} className="flex items-center gap-2 whitespace-nowrap text-[1.1875rem] font-bold text-ink">
                  <CheckIcon className="h-5 w-5 shrink-0 text-[#1F6B3D]" />
                  {text}
                </li>
              ))}
            </ul>
            </div>
            )}

            <div className={taster ? "pt-4" : "pt-6"}>
              {taster ? (
                <WorkoutCta label={stage === "claiming" ? G.claiming : G.cta} onClick={() => void claim()} disabled={stage === "claiming"} track="pay:claim_gift" />
              ) : (
              /* Gold on the one decisive tap (owner, 2026-11-25): the gift stands out from the green
                  of the pages around it, with the same shape and size as their button. */
              <button
                type="button"
                onClick={() => void claim()}
                disabled={stage === "claiming"}
                data-track="pay:claim_gift"
                className="gift-cta relative flex min-h-[72px] w-full items-center justify-center gap-3 overflow-hidden rounded-[36px] bg-[linear-gradient(180deg,#F8D46A_0%,#E9AE2E_100%)] px-5 font-display text-[1.5rem] font-extrabold text-[#173F27] shadow-[0_14px_30px_rgb(201_138_18/0.45),inset_0_1px_0_rgb(255_255_255/0.6)] ring-4 ring-[#F8D46A]/35 transition-transform duration-[var(--dur-fast)] hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-60"
              >
                <GiftIcon className="h-7 w-7 shrink-0" />
                {stage === "claiming" ? G.claiming : G.cta}
              </button>
              )}
              {G.underCta ? (
                <p className="mt-3 text-center text-[0.9375rem] font-bold text-ink-soft">{G.underCta}</p>
              ) : null}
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
function TasterOffer({ name, level, goal }: { name: string | null; level?: string; goal: string }) {
  const G = TASTER_COPY;
  const photo = levelPicture(level);
  const rows = [
    { Icon: ClipboardIcon, text: G.highlights[0] },
    { Icon: ClockIcon, text: G.highlights[1] },
    { Icon: GOAL_ICON[goal], text: G.goalBenefit[goal] },
  ];
  return (
    <div className="my-auto flex flex-col">
      <h1 id="payment-heading" className="text-center font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
        {name ? <span className="text-[#1F6B3D]">{name},</span> : null} {G.headingLead}{" "}
        <span className="whitespace-nowrap text-[#1F6B3D]">{G.headingGift}</span>
      </h1>
      <div className={`relative mx-auto mt-5 overflow-hidden rounded-[28px] shadow-[0_14px_34px_rgb(20_60_40/0.18)] ${photo.wide ? "aspect-[2/1] w-full" : "aspect-square w-[clamp(150px,100dvh_-_572px,280px)]"}`}>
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
function Claimed({ signinCode, taster, level }: { signinCode: string | null; taster: boolean; level?: string }) {
  const G = taster ? TASTER_COPY : GIFT_COPY;
  const [existing, setExisting] = useState(false);
  useEffect(() => setExisting(wasExistingAccount()), []);
  const copy = existing ? { ...G.claimed, ...G.existing } : G.claimed;
  return (
    <div className="flex flex-1 flex-col">
      <h1 className="font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
        {copy.title} <span className="inline-block text-[#1F6B3D]">{copy.titleGift}</span>
      </h1>
      <p className="mx-auto mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-white/80 px-3.5 py-2 text-[0.9375rem] font-bold text-ink-soft shadow-[0_2px_10px_rgb(31_107_61/0.08)]">
        <GiftIcon className="h-5 w-5 shrink-0 text-[#C98A12]" />
        {copy.lede}
      </p>
      {taster ? (
        <div className="my-auto pt-6">
          <div className={`relative mx-auto ${levelPicture(level).wide ? "aspect-[2/1] w-full max-w-[400px]" : "aspect-[4/5] w-[min(100%,240px,30dvh)]"} overflow-hidden rounded-3xl shadow-[0_10px_28px_rgb(0_0_0/0.10)]`}>
            <Image src={levelPicture(level).image} alt={levelPicture(level).alt} fill sizes="400px" className="object-cover" />
          </div>
        </div>
      ) : null}
      <div className="mt-auto pt-6">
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
