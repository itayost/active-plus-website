"use client";

import { useEffect, useState } from "react";
import { pushTag } from "@/lib/analytics/tags";
import { openAppHref } from "@/lib/payment/app-signin";
import { downloadWasTapped, needsOpenPrompt } from "@/lib/payment/came-back";
import { CHECKOUT_COPY } from "@/lib/payment/copy";

const S = CHECKOUT_COPY.success.cameBack;

/**
 * On an iPhone, after the download tap and the trip to the App Store: one card at the bottom with the
 * link that opens the app signed in. Shown when the tab is visible again, or at once when Safari reloaded it.
 */
export default function OpenAppPrompt({ signinCode }: { signinCode: string | null }) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!signinCode || !needsOpenPrompt(navigator.userAgent)) return;
    if (downloadWasTapped()) setOpen(true);
    const onVisible = () => {
      if (document.visibilityState === "visible" && downloadWasTapped()) setOpen(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [signinCode]);

  if (!signinCode || !open || dismissed) return null;

  return (
    <div role="dialog" aria-labelledby="open-app-title" className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-[560px] rounded-[1.75rem] bg-white p-5 text-center shadow-[0_-10px_40px_-8px_rgb(14_94_56/0.45)] ring-1 ring-green-deep/15">
        <p id="open-app-title" className="font-display text-[1.35rem] font-extrabold text-green-deep">{S.title}</p>
        <p className="mt-1 text-[1.05rem] text-ink-soft">{S.body}</p>
        <a
          href={openAppHref(signinCode)}
          onClick={() => pushTag({ event: "open_app_signed_in" })}
          className="mt-4 flex min-h-[64px] w-full items-center justify-center rounded-[32px] bg-gradient-to-b from-[#2E9E5B] to-green-deep px-4 font-display text-[1.25rem] font-extrabold text-white shadow-[0_14px_30px_-12px_rgb(14_94_56/0.75)]"
        >
          {S.open}
        </a>
        <button type="button" onClick={() => setDismissed(true)} className="mt-2 min-h-[48px] w-full font-display text-[1.05rem] font-bold text-ink-soft">
          {S.later}
        </button>
      </div>
    </div>
  );
}
