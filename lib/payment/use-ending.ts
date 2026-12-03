"use client";

import { useEffect, useState } from "react";
import { handedOverSessionId } from "@/lib/funnel/storage";
import { tasterFor } from "./ending-variant";

/** undefined until the browser knows its half, so no visitor sees one ending turn into the other. */
export function useTasterEnding(taster: boolean, preview = false): boolean | undefined {
  const [ending, setEnding] = useState<boolean | undefined>(taster && !preview ? undefined : taster);
  useEffect(() => {
    setEnding(preview ? taster : tasterFor(taster, handedOverSessionId()));
  }, [taster, preview]);
  return ending;
}
