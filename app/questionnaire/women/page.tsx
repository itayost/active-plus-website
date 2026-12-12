import type { Metadata, Viewport } from "next";
import Funnel from "@/components/funnel/Funnel";
import { RESUME_SCRIPT } from "@/lib/funnel/resume-script";

/** The ad link that opens on the age question with the gender answered (lib/funnel/entry-gender). */
export const metadata: Metadata = {
  title: "בדיקת התאמה",
  description: "כמה שאלות קצרות כדי להתאים לך תוכנית אימון אישית.",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#F7F9FC" };

export default function QuestionnaireWomenPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: RESUME_SCRIPT }} />
      <Funnel entryGender="female" />
    </>
  );
}
