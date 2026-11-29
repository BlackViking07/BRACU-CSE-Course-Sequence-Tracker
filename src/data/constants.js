/**
 * Academic constants and canonical identifiers for BRACU CS & CSE programs.
 */

export const MAJORS = Object.freeze({
  CS: "CS",
  CSE: "CSE",
});

export const MAJOR_LIST = Object.freeze([MAJORS.CS, MAJORS.CSE]);

export const PLACEMENT_COMBINATIONS = Object.freeze({
  ENG091_MAT092: "ENG091_MAT092",
  ENG091_MAT110: "ENG091_MAT110",
  ENG101_MAT092: "ENG101_MAT092",
  ENG101_MAT110: "ENG101_MAT110",
  ENG102_MAT092: "ENG102_MAT092",
  ENG102_MAT110: "ENG102_MAT110",
});

export const PLACEMENT_LIST = Object.freeze([
  PLACEMENT_COMBINATIONS.ENG091_MAT092,
  PLACEMENT_COMBINATIONS.ENG091_MAT110,
  PLACEMENT_COMBINATIONS.ENG101_MAT092,
  PLACEMENT_COMBINATIONS.ENG101_MAT110,
  PLACEMENT_COMBINATIONS.ENG102_MAT092,
  PLACEMENT_COMBINATIONS.ENG102_MAT110,
]);

export const PLACEMENT_LABELS = Object.freeze({
  [PLACEMENT_COMBINATIONS.ENG091_MAT092]: "ENG091 + MAT092",
  [PLACEMENT_COMBINATIONS.ENG091_MAT110]: "ENG091 + MAT110",
  [PLACEMENT_COMBINATIONS.ENG101_MAT092]: "ENG101 + MAT092",
  [PLACEMENT_COMBINATIONS.ENG101_MAT110]: "ENG101 + MAT110",
  [PLACEMENT_COMBINATIONS.ENG102_MAT092]: "ENG102 + MAT092",
  [PLACEMENT_COMBINATIONS.ENG102_MAT110]: "ENG102 + MAT110",
});

export const CATEGORIES = Object.freeze({
  program: { id: "program", label: "Program Core" },
  school: { id: "school", label: "School Core" },
  gened: { id: "gened", label: "GenEd" },
  "gened-nc": { id: "gened-nc", label: "GenEd (Non-credit)" },
  elective: { id: "elective", label: "Program Elective" },
  thesis: { id: "thesis", label: "Thesis / Project / Internship" },
});

/**
 * Normalizes major input (case-insensitive) to canonical "CS" or "CSE".
 */
export function normalizeMajor(major) {
  if (typeof major !== "string") return null;
  const upper = major.trim().toUpperCase();
  if (upper === MAJORS.CS || upper === MAJORS.CSE) {
    return upper;
  }
  return null;
}

/**
 * Normalizes placement string formats such as:
 * - "ENG091_MAT092"
 * - "ENG091 + MAT092"
 * - "ENG091+MAT092"
 * - "cs-eng091-mat092" / "cse-eng091-mat092"
 */
export function normalizePlacementCombination(placement) {
  if (typeof placement !== "string") return null;
  const cleaned = placement
    .trim()
    .toUpperCase()
    .replace(/^(CS|CSE)[-_]/, "")
    .replace(/\s*\+\s*/g, "_")
    .replace(/[-\s]+/g, "_");

  if (Object.prototype.hasOwnProperty.call(PLACEMENT_COMBINATIONS, cleaned)) {
    return PLACEMENT_COMBINATIONS[cleaned];
  }
  return null;
}
