import { MAJORS, PLACEMENT_COMBINATIONS } from "./constants.js";
import { getCourseSequence } from "./sequenceService.js";

/**
 * Legacy blueprint grid adapter for index.html, derived directly from the
 * canonical CSE + ENG091_MAT092 reference sequence under the approved
 * conflict-resolution policies:
 * - Primary source of truth: CSE reference HTML (CSE_SEQUENCES[0]).
 * - CSE360 is NOT included in ENG091+MAT092 (present only in MAT110 placements).
 * - CSE490 IS included in Sem 11 (hp: ["CSE460"]).
 * - CSE341 uses HP (CSE321 + CSE340), CSE420 uses HP (CSE221 + CSE331 + CSE341),
 *   and CSE461 uses HP (CSE341).
 * - Pre-Thesis I & II carry NO assumed numeric credits (credits: null, excluded).
 * - Unverified legacy 3-credit estimates are retained ONLY for compatibility on
 *   courses that previously carried them, explicitly marked creditVerified: false.
 */

const TRACK_MAP = {
  // Column 1 (Programming Core + Elective I)
  CSE110: 1, CSE111: 1, BNG103: 1, CSE220: 1, CSE221: 1, CSE321: 1,
  CSE370: 1, CSE422: 1, CSE331: 1, CSE420: 1, CSE470: 1, ELEC_1: 1,
  // Column 2 (Math & Data + Elective II)
  MAT092: 2, CSE230: 2, DEV101: 2, STA201: 2, MAT110: 2, MAT120: 2,
  MAT216: 2, MAT215: 2, CSE330: 2, CSE423: 2, CSE471: 2, ELEC_2: 2,
  // Column 3 (English / Physics / Hardware)
  ENG091: 3, ENG101: 3, ENG102: 3, PHY112: 3, CSE250: 3, CSE251: 3,
  CSE260: 3, CSE340: 3, CSE341: 3, CSE460: 3, CSE461: 3, CSE490: 3,
  // Column 4 (GenEd & Support)
  PHY111: 4, HUM103: 4, GENED_4: 4, GENED_5: 4, GENED_6: 4, GENED_7: 4,
  CSE350: 4, CSE320: 4, CSE421: 4, GENED_12: 4,
  // Column 5 (Thesis Track)
  PRE_THESIS_1: 5, PRE_THESIS_2: 5, CSE400: 5, CSE400_EXP: 5,
};

const CAT_TO_LEGACY_CLASS = {
  program: "core",
  school: "schoolcore",
  gened: "gened",
  "gened-nc": "genedNC",
  elective: "elective",
  thesis: "thesis",
};

// Courses that previously had unverified legacy 3-credit estimates in the original repo
const LEGACY_UNVERIFIED_3CR_IDS = new Set([
  "CSE110", "CSE111", "BNG103", "CSE220", "CSE221", "CSE321", "CSE370",
  "CSE422", "CSE331", "CSE420", "CSE470", "ELEC_1",
  "CSE230", "DEV101", "STA201", "MAT110", "MAT120", "MAT216", "MAT215",
  "CSE330", "CSE423", "CSE471", "ELEC_2",
  "ENG101", "ENG102", "PHY112", "CSE250", "CSE251", "CSE260", "CSE340",
  "CSE341", "CSE460", "CSE461",
  "PHY111", "HUM103", "GENED_4", "GENED_5", "GENED_6", "GENED_7",
  "CSE350", "CSE320", "CSE421", "GENED_12",
]);

const canonicalCseBaseline = getCourseSequence(
  MAJORS.CSE,
  PLACEMENT_COMBINATIONS.ENG091_MAT092,
);

export const LEGACY_CSE_DATA = canonicalCseBaseline.semesters.flatMap(
  (semEntry, semIdx) =>
    semEntry.courses.map((course) => {
      const hasLegacy3Cr = LEGACY_UNVERIFIED_3CR_IDS.has(course.id);
      const isNonCreditOrDeferred =
        course.cat === "gened-nc" || course.isOptionalDeferred;

      let credit = null;
      let creditVerified = false;
      let creditSource = "reference_unspecified";

      if (isNonCreditOrDeferred) {
        credit = 0;
        creditVerified = true;
        creditSource =
          course.cat === "gened-nc"
            ? "reference_non_credit"
            : "reference_deferred_excluded";
      } else if (course.isMilestone) {
        // Policy Conflict D: Do not assign numeric credits to Pre-Thesis I or II
        credit = null;
        creditVerified = false;
        creditSource = "reference_milestone_not_a_course";
      } else if (course.creditVerified && typeof course.credits === "number") {
        credit = course.credits;
        creditVerified = true;
        creditSource = course.creditSource;
      } else if (hasLegacy3Cr) {
        credit = 3;
        creditVerified = false;
        creditSource = "legacy_repo_unverified";
      }

      const legacyItem = {
        id: course.id,
        code:
          course.id === "ELEC_1"
            ? "Elective I"
            : course.id === "ELEC_2"
              ? "Elective II"
              : course.editable
                ? "GenEd"
                : course.code.replace(" (Non-credit)", ""),
        track: TRACK_MAP[course.id] ?? 1,
        row: semIdx + 1,
        cat: CAT_TO_LEGACY_CLASS[course.cat] || "core",
        hp: [...course.hp],
        sp: [...course.sp],
        credit,
        creditVerified,
        creditSource,
        excludeFromTotal: !!course.excludeFromTotal,
      };

      if (course.editable) {
        legacyItem.editable = true;
        legacyItem.defText = course.cat === "elective" ? "" : "GenEd";
      }
      if (course.isMilestone) {
        legacyItem.note = course.id === "PRE_THESIS_1" ? "(Part I)" : "(Part II)";
        legacyItem.code =
          course.id === "PRE_THESIS_1" ? "Pre-Thesis I" : "Pre-Thesis II";
      } else if (course.id === "CSE400") {
        legacyItem.code = "Final Thesis";
        legacyItem.note = "CSE400";
      } else if (course.id === "CSE400_EXP") {
        legacyItem.code = "Final Thesis";
        legacyItem.note = "(if deferred) CSE400";
      }

      return legacyItem;
    }),
);

export const LEGACY_ROW_LABELS = canonicalCseBaseline.semesters.map((s) => s.sem);

export const LEGACY_CATEGORIES = {
  core: { name: "Program Core", total: 0, done: 0 },
  schoolcore: { name: "School Core", total: 0, done: 0 },
  gened: { name: "GenEd", total: 0, done: 0 },
  elective: { name: "Electives", total: 0, done: 0 },
  thesis: { name: "Thesis / Capstone", total: 0, done: 0 },
};

/**
 * Maps legacy pre-Step-02 localStorage node IDs to canonical CSE IDs.
 */
export const LEGACY_ID_MIGRATION_MAP = Object.freeze({
  DEVEMB101: "DEV101",
  ElectiveI: "ELEC_1",
  ElectiveII: "ELEC_2",
  GEN_R4: "GENED_4",
  GEN_R5: "GENED_5",
  GEN_R6: "GENED_6",
  GEN_R7: "GENED_7",
  GEN_R12: "GENED_12",
  PRETHESIS1: "PRE_THESIS_1",
  PRETHESIS2: "PRE_THESIS_2",
  FINALTHESIS: "CSE400",
  DEFERRED: "CSE400_EXP",
});
