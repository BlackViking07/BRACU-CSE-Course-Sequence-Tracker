/**
 * Academic constants and canonical identifiers for BRACU CS, CSE & EEE programs.
 */

export const MAJORS = Object.freeze({
  CS: "CS",
  CSE: "CSE",
  EEE: "EEE",
});

export const MAJOR_LIST = Object.freeze([MAJORS.CS, MAJORS.CSE, MAJORS.EEE]);

export const PLACEMENT_COMBINATIONS = Object.freeze({
  ENG091_MAT092: "ENG091_MAT092",
  ENG091_MAT110: "ENG091_MAT110",
  ENG101_MAT092: "ENG101_MAT092",
  ENG101_MAT110: "ENG101_MAT110",
  ENG102_MAT092: "ENG102_MAT092",
  ENG102_MAT110: "ENG102_MAT110",
  STANDARD: "STANDARD",
});

export const PLACEMENT_LIST = Object.freeze([
  PLACEMENT_COMBINATIONS.ENG091_MAT092,
  PLACEMENT_COMBINATIONS.ENG091_MAT110,
  PLACEMENT_COMBINATIONS.ENG101_MAT092,
  PLACEMENT_COMBINATIONS.ENG101_MAT110,
  PLACEMENT_COMBINATIONS.ENG102_MAT092,
  PLACEMENT_COMBINATIONS.ENG102_MAT110,
]);

export const EEE_PLACEMENT_LIST = Object.freeze([
  PLACEMENT_COMBINATIONS.STANDARD,
]);

export const PLACEMENT_LABELS = Object.freeze({
  [PLACEMENT_COMBINATIONS.ENG091_MAT092]: "ENG091 + MAT092",
  [PLACEMENT_COMBINATIONS.ENG091_MAT110]: "ENG091 + MAT110",
  [PLACEMENT_COMBINATIONS.ENG101_MAT092]: "ENG101 + MAT092",
  [PLACEMENT_COMBINATIONS.ENG101_MAT110]: "ENG101 + MAT110",
  [PLACEMENT_COMBINATIONS.ENG102_MAT092]: "ENG102 + MAT092",
  [PLACEMENT_COMBINATIONS.ENG102_MAT110]: "ENG102 + MAT110",
  [PLACEMENT_COMBINATIONS.STANDARD]: "Standard schedule",
});

export const CATEGORIES = Object.freeze({
  program: { id: "program", label: "Program Core" },
  school: { id: "school", label: "School Core" },
  gened: { id: "gened", label: "GenEd" },
  "gened-nc": { id: "gened-nc", label: "GenEd (Non-credit)" },
  elective: { id: "elective", label: "Program Elective" },
  thesis: { id: "thesis", label: "Thesis / Project" },
});

function normalizeDefinedMajor(major) {
  if (typeof major !== "string") return null;
  const upper = major.trim().toUpperCase();
  if (Object.prototype.hasOwnProperty.call(MAJORS, upper)) {
    return MAJORS[upper];
  }
  return null;
}

/**
 * Normalizes active UI/catalog major input (case-insensitive) to a member of MAJOR_LIST.
 */
export function normalizeMajor(major) {
  const canonical = normalizeDefinedMajor(major);
  if (canonical && MAJOR_LIST.includes(canonical)) {
    return canonical;
  }
  return null;
}

/**
 * Normalizes placement string formats such as:
 * - "ENG091_MAT092"
 * - "ENG091 + MAT092"
 * - "ENG091+MAT092"
 * - "cs-eng091-mat092" / "cse-eng091-mat092"
 * - "STANDARD" / "Standard schedule" / "eee-standard"
 */
export function normalizePlacementCombination(placement) {
  if (typeof placement !== "string") return null;
  const cleaned = placement
    .trim()
    .toUpperCase()
    .replace(/^(CS|CSE|EEE)[-_]/, "")
    .replace(/\s*\+\s*/g, "_")
    .replace(/[-\s]+/g, "_");

  if (cleaned === "STANDARD_SCHEDULE") {
    return PLACEMENT_COMBINATIONS.STANDARD;
  }
  if (Object.prototype.hasOwnProperty.call(PLACEMENT_COMBINATIONS, cleaned)) {
    return PLACEMENT_COMBINATIONS[cleaned];
  }
  return null;
}

export function getPlacementsForMajor(major) {
  const canonical = normalizeDefinedMajor(major);
  if (canonical === MAJORS.CS || canonical === MAJORS.CSE) {
    return PLACEMENT_LIST;
  }
  if (canonical === MAJORS.EEE) {
    return EEE_PLACEMENT_LIST;
  }
  return Object.freeze([]);
}

export function majorUsesPlacementChoice(major) {
  const canonical = normalizeDefinedMajor(major);
  return canonical === MAJORS.CS || canonical === MAJORS.CSE;
}

export function isValidMajorPlacementPair(major, placement) {
  const canonicalMajor = normalizeDefinedMajor(major);
  const canonicalPlacement = normalizePlacementCombination(placement);
  if (!canonicalMajor || !canonicalPlacement) {
    return false;
  }
  return getPlacementsForMajor(canonicalMajor).includes(canonicalPlacement);
}

export function getAllConfigPairs() {
  const pairs = [];
  for (const major of MAJOR_LIST) {
    for (const placementCombination of getPlacementsForMajor(major)) {
      pairs.push({
        key: `${major}+${placementCombination}`,
        major,
        placementCombination,
      });
    }
  }
  return pairs;
}
