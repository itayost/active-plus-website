/**
 * The trainer who goes through the questionnaire with you (owner, 2026-12-12): a small round photo
 * of the app's own trainer above each question, the female trainer for a woman, the male for a man.
 */
const TRAINER = {
  female: { src: "/img/funnel/trainer-female-face.jpg", line: "יוליה, המאמנת שלך" },
  male: { src: "/img/funnel/trainer-male-face.jpg", line: "מידד, המאמן שלך" },
} as const;

export default function TrainerCompanion({ gender }: { gender: "female" | "male" }) {
  const t = TRAINER[gender];
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="relative shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={t.src}
          alt=""
          width={48}
          height={48}
          className="h-12 w-12 rounded-full object-cover shadow-[0_4px_12px_rgb(16_32_64/0.18)] ring-2 ring-white"
        />
        <span aria-hidden="true" className="absolute bottom-0 end-0 h-3 w-3 rounded-full bg-[#4ade80] ring-2 ring-white" />
      </span>
      <span className="text-[0.9375rem] font-bold text-[color:var(--q-muted)]">{t.line}</span>
    </div>
  );
}
