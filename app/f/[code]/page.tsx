import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoreButtons from "@/components/payment/StoreButtons";
import { Shell } from "@/components/ui/Section";
import { familyAppLink, normalizeFamilyCode, spacedFamilyCode } from "@/lib/family/invite-code";

/**
 * The family invite a trainee sends on WhatsApp: peilimplus.co.il/f/<code> (owner, 2026-11-28;
 * page 2026-12-01, the link used to end on "page not found"). One button opens the app on the
 * invite; without the app, the stores, then the code to type in "יש לי קוד". Nothing about the
 * inviter is shown or looked up: the code alone, never in a title, a log or the page report.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "הזמנה למשפחה בפעילים פלוס",
  description: "התחברו למשפחה שלכם בפעילים פלוס ותראו את ההתקדמות שלהם.",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ code: string }> };

const OPEN_APP_CLASSES =
  "inline-flex min-h-[58px] w-full items-center justify-center rounded-[29px] bg-cta px-8 font-display " +
  "text-lead font-extrabold tracking-tight text-white shadow-cta active:scale-[0.97] forced-colors:border-2";

export default async function FamilyInvitePage({ params }: Props) {
  const code = normalizeFamilyCode((await params).code);
  if (!code) notFound();

  return (
    <section className="bg-surface py-[var(--section-y)]">
      <Shell width="narrow">
        <h1 className="text-h2 font-display font-extrabold text-blue">הוזמנתם להתחבר למשפחה</h1>
        <p className="mt-5 max-w-measure text-lead text-ink-soft">
          מישהו מהמשפחה מתאמן בפעילים פלוס ורוצה שתראו את ההתקדמות שלו, ותוכלו לשלוח לו &quot;כל הכבוד&quot; בלחיצה.
        </p>

        <h2 className="mt-10 text-h3 font-display font-extrabold text-ink">יש לכם את האפליקציה?</h2>
        <a href={familyAppLink(code)} className={`${OPEN_APP_CLASSES} mt-4 max-w-[420px]`} data-track="family_open_app">
          פתיחה באפליקציה
        </a>

        <h2 className="mt-10 text-h3 font-display font-extrabold text-ink">עוד אין לכם?</h2>
        <p className="mt-2 text-lead text-ink-soft">מורידים, נכנסים עם מספר הטלפון, ובמסך הבית לוחצים &quot;יש לי קוד&quot;.</p>
        <StoreButtons className="mt-4 flex flex-wrap gap-4" size="lg" />

        <div className="mt-10 max-w-[420px] rounded-3xl border-2 border-hairline bg-white p-6 text-center">
          <p className="text-base text-ink-soft">הקוד שלכם</p>
          <p className="mt-2 font-display text-h3 font-extrabold tracking-[0.18em] text-ink" dir="ltr">
            {spacedFamilyCode(code)}
          </p>
          <p className="mt-2 text-base text-ink-soft">בתוקף שבוע מרגע השליחה</p>
        </div>
      </Shell>
    </section>
  );
}
