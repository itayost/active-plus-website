import { Frank_Ruhl_Libre } from "next/font/google";

/**
 * The questionnaire's title serif (owner, 2026-12-04: "פרימיום הכל"), as on the premium
 * story ads. Only the questionnaire loads it; the rest of the site stays on Heebo.
 */
export const titleSerif = Frank_Ruhl_Libre({
  subsets: ["hebrew", "latin"],
  weight: ["700", "900"],
  display: "swap",
  variable: "--font-title",
});
