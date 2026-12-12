/**
 * One tap on a multi-select answer. "none" stands alone: picking it clears the rest, and
 * picking anything else clears it (owner, 2026-12-12; same rule as the pain areas).
 */
export function toggleMulti(selected: readonly string[], value: string): string[] {
  if (selected.includes(value)) return selected.filter((v) => v !== value);
  if (value === "none") return ["none"];
  return [...selected.filter((v) => v !== "none"), value];
}
