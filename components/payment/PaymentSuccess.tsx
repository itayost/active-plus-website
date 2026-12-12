"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LINKISH } from "@/components/ui/linkish";
import { CheckIcon } from "@/components/ui/icons";
import { takePendingPurchase } from "@/lib/analytics/pending-purchase";
import { purchaseEvent, pushTag } from "@/lib/analytics/tags";
import type { Answers } from "@/lib/funnel/types";
import { clearPendingPayment } from "@/lib/funnel/storage";
import { clearCheckoutDraft, readPaymentGender, waitForAccess } from "@/lib/payment/checkout";
import { PROGRAM_CARDS } from "@/lib/constants";
import { WEB_CHECKOUT_ENABLED } from "@/lib/payment/config";
import { CHECKOUT_COPY, gendered } from "@/lib/payment/copy";
import { loadSupabaseSession } from "@/lib/supabase/lazy";
import { createAppSignin, storedAppSignin } from "@/lib/payment/app-signin";
import FirstWorkoutSteps from "./FirstWorkoutSteps";
import DownloadAppButton from "./DownloadAppButton";
import OpenAppPrompt from "./OpenAppPrompt";

const S = CHECKOUT_COPY.success;

type State = "checking" | "active" | "pending";

/** Grow's success URL lands here. The webhook activates the subscription; this page only waits to see it. */
export default function PaymentSuccess() {
  const [state, setState] = useState<State>("checking");
  const [gender, setGender] = useState<Answers["gender"]>(undefined);
  const [signinCode, setSigninCode] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    // The checkout draft is done with once paid: nothing personal stays in the tab.
    setGender(readPaymentGender());
    clearCheckoutDraft();
    clearPendingPayment();
    void (async () => {
      // A reload after the app code was made: this page already let its session go.
      const kept = storedAppSignin();
      if (kept) {
        setSigninCode(kept.code);
        setState("active");
        return;
      }
      const supabase = await loadSupabaseSession();
      if (!supabase) {
        if (alive) setState("pending");
        return;
      }
      const result = await waitForAccess(
        async () => {
          const { data, error } = await supabase.functions.invoke("checkUserSubscription", { body: {} });
          return !error && (data as { hasAccess?: unknown } | null)?.hasAccess === true;
        },
        { stopped: () => !alive },
      );
      if (!alive) return;
      if (result === "active") {
        // Reported only once the server has the subscription active, and taken once: a reload reports nothing.
        // Still pending, it stays stored, so a reload that then finds the subscription active reports it.
        const purchase = takePendingPurchase();
        if (purchase) pushTag(purchaseEvent(purchase));
      }
      setState(result === "active" ? "active" : "pending");
      // Paid and active: a one-time code that opens the app signed in (owner, 2026-11-21).
      if (result === "active") {
        const signin = await createAppSignin(supabase).catch(() => null);
        if (alive && signin) setSigninCode(signin.code);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const title = gender ? gendered(gender, S.title) : S.titleNeutral;

  return (
    <div>
      {/* The welcome on green, no photo (owner, 2026-11-16; it had one from 2026-11-14). */}
      <div className="rounded-b-[2rem] bg-gradient-to-b from-[#2E9E5B] to-green-deep text-white">
        <div className="gutter-x flex min-h-[19rem] flex-col items-center justify-end pb-10 pt-14 text-center">
          <span className="success-pop mb-4 inline-flex items-center gap-2 rounded-pill bg-white px-4 py-1.5 font-display text-[1rem] font-bold text-green-deep shadow-lift-2">
            <CheckIcon className="h-5 w-5" aria-hidden="true" />
            {S.paidChip}
          </span>
          <h1 id="payment-success-heading" className="font-display text-[clamp(1.9rem,1.4rem+1.7vw,3.2rem)] font-extrabold leading-[1.1]">{title}</h1>
          <p className="mt-3 font-display text-[1.35rem] font-bold">{S.tagline}</p>
          <p role="status" className="mx-auto mt-3 max-w-measure text-[1.05rem] text-white/90">
            <Message state={state} />
          </p>
        </div>
      </div>

      <div className="gutter-x pb-10">
        {/* The one action left, laid out as the way to the first workout (owner, 2026-11-16). */}
        <FirstWorkoutSteps signinCode={signinCode} />

        <h2 className="mt-10 font-display text-[1.5rem] font-extrabold">{S.insideTitle}</h2>
        <div className="mt-4 grid gap-4">
          {PROGRAM_CARDS.map((card) => (
            <div key={card.id} className="overflow-hidden rounded-tile bg-surface shadow-card">
              <div className="relative h-40">
                <Image src={card.image} alt={card.alt} fill sizes="(max-width: 560px) 100vw, 560px" className="object-cover" style={{ objectPosition: card.focus }} />
              </div>
              <div className="p-4">
                <strong className="block font-display text-[1.2rem] font-bold">{card.title}</strong>
                <p className="mt-1 text-ink-soft">{card.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-tile bg-green-wash p-5 text-center">
          <p className="font-display text-[1.25rem] font-extrabold text-green-deep">{S.closing}</p>
          <div className="mt-4">
            <DownloadAppButton signinCode={signinCode} />
          </div>
        </div>

        {WEB_CHECKOUT_ENABLED ? (
          // Not prefetched: the account page is per-session, so a prefetch only costs a request.
          <div className="mt-6 text-center">
            <Link href="/account/subscription" prefetch={false} className={LINKISH}>
              {S.manage}
            </Link>
          </div>
        ) : null}
      </div>
      <OpenAppPrompt signinCode={signinCode} />
    </div>
  );
}

/** The status line: the invoice goes by WhatsApp to the phone the buyer signed in with. */
function Message({ state }: { state: State }) {
  if (state === "checking") return <>{S.checking}</>;
  if (state === "pending") return <>{S.pending}</>;
  return <>{S.received}</>;
}
