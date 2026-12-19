"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { copySigninForApp, downloadHref, openAppHref, storedAppPhone } from "@/lib/payment/app-signin";

/**
 * The iPhone's way into the app (owner, 2026-12-13). The App Store opens the new app with nothing
 * from the site, so the app shows its opening screen; the account is reached through its own
 * "משתמשים רשומים? לחצו כאן" and the phone verified here. Shown before the store and again on the
 * way back. The words in quotes must stay the app's own (PetichaView loginRow).
 */
/**
 * The code goes on the clipboard inside the tap, before the store (owner, 2026-12-13): the app reads
 * it on its first open and signs in by itself. The steps stay as the way in when it cannot.
 */
async function goToStore(signinCode: string | null): Promise<void> {
  if (signinCode) await copySigninForApp(signinCode);
  window.location.assign(downloadHref(signinCode));
}

export default function IphoneSteps({ title, signinCode }: { title: string; signinCode: string | null }) {
  const [phone, setPhone] = useState<string | null>(null);
  useEffect(() => setPhone(storedAppPhone()), []);
  const steps = [
    "מורידים את האפליקציה מה‑App Store",
    "פותחים אותה ולוחצים למטה על ״משתמשים רשומים? לחצו כאן״",
    phone ? `מקלידים את המספר ${phone} ואת הקוד שמגיע ב-SMS` : "מקלידים את מספר הטלפון ואת הקוד שמגיע ב-SMS",
  ];
  if (signinCode) return <OneTap title={title} signinCode={signinCode} />;
  return (
    <div className="my-auto flex flex-col">
      <h1 className="text-center font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
        {title}
      </h1>
      <p className="mt-3 text-center text-[1.0625rem] font-bold text-ink-soft">כך נכנסים אליו באייפון:</p>
      <ol className="mt-5 grid gap-3">
        {steps.map((text, i) => (
          <li key={text} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-3 text-[clamp(1rem,4.5vw,1.125rem)] font-bold leading-snug text-ink shadow-[0_4px_14px_rgb(20_60_40/0.07)]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E3F4E9] font-display text-[1.125rem] font-extrabold text-[#1F6B3D]">{i + 1}</span>
            <span dir="rtl">{text}</span>
          </li>
        ))}
      </ol>
      <div className="pt-6">
        <Button onClick={() => void goToStore(signinCode)} size="lg" className="min-h-[64px] w-full rounded-[32px] text-[1.25rem]" track="pay:iphone_download">
          להורדה מה‑App Store
        </Button>
        {signinCode ? (
          <a
            href={openAppHref(signinCode)}
            data-track="pay:iphone_open_app"
            className="mt-3 flex min-h-[60px] w-full items-center justify-center rounded-[32px] border-2 border-green-deep bg-white/70 px-5 font-display text-[1.125rem] font-bold text-green-deep"
          >
            האפליקציה כבר אצלי, לפתוח
          </a>
        ) : null}
      </div>
    </div>
  );
}

/**
 * With a sign-in code (owner, 2026-12-13: "one button, smooth and premium"): the button copies the
 * code and opens the App Store; the app's first screen asks for one tap on "הדבק" and the trainee is
 * in. The numbered steps stay for a visitor without a code.
 */
function OneTap({ title, signinCode }: { title: string; signinCode: string }) {
  return (
    <div className="my-auto flex flex-col items-center text-center">
      <h1 className="font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.375rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink">
        {title}
      </h1>
      <p className="mt-3 max-w-[22rem] text-[clamp(1.0625rem,4.6vw,1.1875rem)] font-bold leading-snug text-ink-soft">
        מורידים את האפליקציה, פותחים אותה ולוחצים <span className="whitespace-nowrap text-green-deep">״הדבקה״</span>. נכנסים ישר, בלי קוד ובלי SMS.
      </p>
      <div className="mt-7 w-full">
        <Button onClick={() => void goToStore(signinCode)} size="lg" className="min-h-[68px] w-full rounded-[34px] text-[1.3125rem] shadow-[0_10px_28px_rgb(31_107_61/0.28)]" track="pay:iphone_download">
          להורדת האפליקציה
        </Button>
        <a
          href={openAppHref(signinCode)}
          data-track="pay:iphone_open_app"
          className="mt-3 flex min-h-[60px] w-full items-center justify-center font-display text-[1.0625rem] font-bold text-green-deep underline underline-offset-4"
        >
          האפליקציה כבר אצלי, לפתוח
        </a>
      </div>
    </div>
  );
}
