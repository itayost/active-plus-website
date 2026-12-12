"use client";

import { useEffect, useState } from "react";
import { handedOverSessionId } from "@/lib/funnel/storage";
import { giftWordingFor, tasterFor, type GiftWording } from "./ending-variant";

/** undefined until the browser knows its half, so no visitor sees one ending turn into the other. */
export function useTasterEnding(taster: boolean, preview = false): boolean | undefined {
  const [ending, setEnding] = useState<boolean | undefined>(taster && !preview ? undefined : taster);
  useEffect(() => {
    setEnding(preview ? taster : tasterFor(taster, handedOverSessionId()));
  }, [taster, preview]);
  return ending;
}

/**
 * The visitor's half of the wording test: undefined until the browser knows it. A local preview
 * (never in production) may pick one with ?wording=trial.
 */
export function useGiftWording(): GiftWording | undefined {
  const [wording, setWording] = useState<GiftWording | undefined>(undefined);
  useEffect(() => {
    const preview = process.env.NODE_ENV !== "production" ? new URLSearchParams(window.location.search).get("wording") : null;
    setWording(preview === "trial" || preview === "gift" ? preview : giftWordingFor(handedOverSessionId()));
  }, []);
  return wording;
}
