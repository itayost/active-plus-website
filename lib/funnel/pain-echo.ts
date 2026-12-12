import type { Answers } from "./types";

/**
 * The screen after the pain question (owner, 2026-12-12): it tells the visitor what their answer
 * means, in the spirit of the "you are not alone" screens of large fitness funnels, but with our
 * own numbers only. Tested half and half: "echo" sees the screen, "none" goes straight to the plan
 * loader as before. Drawn once per browser and kept; every funnel event carries it as
 * `pain_echo_variant`, so the office can compare who reaches signup and payment.
 */
export type PainEchoVariant = "echo" | "none";
export const PAIN_ECHO_KEY = "ap.funnel.pain_echo_variant";

type Store = Pick<Storage, "getItem" | "setItem">;

function localStore(): Store | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

const isVariant = (v: unknown): v is PainEchoVariant => v === "echo" || v === "none";

/** The path this browser was given, if it reached the pain question. */
export function storedPainEchoVariant(store: Store | undefined = localStore()): PainEchoVariant | null {
  try {
    const kept = store?.getItem(PAIN_ECHO_KEY);
    return isVariant(kept) ? kept : null;
  } catch {
    return null;
  }
}

/**
 * This browser's path, drawn the first time it is asked for. Off the browser (the server render,
 * the unit tests' routing) there is nothing to keep it in, so nothing is drawn and the screen is
 * skipped, as it always was.
 */
export function painEchoVariant(random: () => number = Math.random, store: Store | undefined = localStore()): PainEchoVariant {
  if (!store) return "none";
  const kept = storedPainEchoVariant(store);
  if (kept) return kept;
  const drawn: PainEchoVariant = random() < 0.5 ? "echo" : "none";
  try {
    store.setItem(PAIN_ECHO_KEY, drawn);
  } catch {
    // Not kept; this visit still gets its path.
  }
  return drawn;
}

/**
 * What visitors who came from the ads answered on the pain question, 60 days to 2026-12-12
 * (funnel_events, screen bodyAreas, from_meta_click). Per cent of each group; a visitor may
 * mark several areas. "core" is ages 60-79, most of the audience; "all" is every age.
 */
type Group = { n: number; pct: Record<string, number>; none: number; multi: number };
type Stats = { core: Group; all: Group };

export const PAIN_STATS: Record<"male" | "female", Stats> = {
  male: {
    core: { n: 194, none: 18, multi: 43, pct: { lower_back: 59, knees: 28, neck: 24, shoulders_neck: 19, hips: 13, ankle: 7, elbows: 4 } },
    all: { n: 240, none: 17, multi: 41, pct: { lower_back: 57, knees: 31, neck: 25, shoulders_neck: 18, hips: 13, ankle: 6, elbows: 4 } },
  },
  female: {
    core: { n: 195, none: 8, multi: 51, pct: { lower_back: 47, knees: 65, neck: 19, shoulders_neck: 16, hips: 23, ankle: 9, elbows: 3 } },
    all: { n: 256, none: 7, multi: 52, pct: { lower_back: 49, knees: 64, neck: 20, shoulders_neck: 17, hips: 22, ankle: 11, elbows: 3 } },
  },
};

/** Below this share a number comforts no one ("3% like you"), so the screen shows none. */
const MIN_PCT = 10;

export const AREA_NAMES: Record<string, string> = {
  neck: "צוואר",
  shoulders_neck: "כתף",
  elbows: "מרפק",
  lower_back: "גב תחתון",
  hips: "ירך",
  knees: "ברך",
  ankle: "קרסול",
};

/** One line per area: what the plan does about it. Kept general: no promise of a result. */
const AREA_PLAN: Record<string, string> = {
  lower_back: "התוכנית שלך תתחיל בחיזוק עדין של הגב ושל השרירים שתומכים בו, בלי תנועות שמעמיסות עליו.",
  knees: "התוכנית שלך תחזק את השרירים סביב הברך, בתרגילים שמתאימים לברכיים.",
  neck: "התוכנית שלך תחזק את השרירים שמחזיקים את הצוואר, בתנועות רגועות ובלי תנועות חדות.",
  shoulders_neck: "התוכנית שלך תחזק את הכתף בהדרגה, בטווח תנועה שנוח לך.",
  hips: "התוכנית שלך תחזק את הירכיים ואת האגן, בתנועות רכות ובקצב שלך.",
  ankle: "התוכנית שלך תחזק את הקרסול ואת שיווי המשקל, עם תמיכה כשצריך.",
  elbows: "התוכנית שלך תשמור על המרפק, בלי עומס על הידיים.",
};

export type PainEcho = {
  kind: "single" | "multi" | "none";
  /** A short label above the number. */
  chip: string;
  /** The share shown in the ring, or null for a screen without a number. */
  pct: number | null;
  title: string;
  body: string;
  /** Where the number comes from, in small type under the text. */
  source: string | null;
  /** The areas marked, by name, for the several-areas screen. */
  areas: string[];
};

const AREA_ORDER = ["lower_back", "knees", "neck", "shoulders_neck", "hips", "ankle", "elbows"];

/** The screen for these answers. Gender unknown reads as a man, as the rest of the funnel does. */
export function painEcho(answers: Answers): PainEcho {
  const female = answers.gender === "female";
  const stats = PAIN_STATS[female ? "female" : "male"];
  const core = answers.age_group === "60_69" || answers.age_group === "70_79";
  const group = core ? stats.core : stats.all;
  const who = female ? "מהנשים" : "מהגברים";
  const where = core ? "בגילך" : "שענו על השאלון";
  const source = core
    ? `מתוך ${group.n} ${female ? "נשים בנות" : "גברים בני"} 60-79 שענו על השאלון`
    : `מתוך ${group.n} ${female ? "נשים" : "גברים"} שענו על השאלון`;
  const areas = AREA_ORDER.filter((a) => (answers.pain_areas ?? []).includes(a));

  if (areas.length === 0) {
    return {
      kind: "none",
      chip: "נקודת פתיחה טובה",
      pct: null,
      title: female ? "הגוף שלך במצב טוב. בואי נשמור עליו ככה." : "הגוף שלך במצב טוב. בוא נשמור עליו ככה.",
      body: "רוב האנשים בגילך כבר מרגישים כאב באזור כלשהו. התוכנית שלך תחזק את הגב, הברכיים ושיווי המשקל, כדי שזה יישאר ככה.",
      source: `רק ${group.none}% ${who} ${where} סימנו שאין להם כאבים`,
      areas: [],
    };
  }

  if (areas.length > 1) {
    return {
      kind: "multi",
      chip: "התוכנית בנויה לזה",
      pct: group.multi,
      title: `${who} ${where} סימנו יותר מאזור אחד`,
      body: "כל אימון שלך ישלב תרגילים לכל האזורים שסימנת, בלי להעמיס על אף אחד מהם.",
      source,
      areas: areas.map((a) => AREA_NAMES[a]),
    };
  }

  const area = areas[0];
  const pct = group.pct[area] ?? 0;
  const shown = pct >= MIN_PCT;
  return {
    kind: "single",
    chip: female ? "את לא לבד" : "אתה לא לבד",
    pct: shown ? pct : null,
    title: shown ? `${who} ${where} סימנו ${AREA_NAMES[area]}, בדיוק כמוך` : `התוכנית שלך תשמור על ה${AREA_NAMES[area]}`,
    body: AREA_PLAN[area],
    source: shown ? source : null,
    areas: [],
  };
}
