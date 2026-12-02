import { PLACEMENT_COMBINATIONS, PLACEMENT_LABELS } from "./constants.js";

/**
 * EEE Program Hard (hp) and Soft (sp) prerequisites.
 * The "Recommended Course Sequences for BSEEE Program (Version V3)" sheet
 * prints no prerequisite arrows, so no prerequisites are invented or enforced.
 */
export const EEE_PREREQUISITES = Object.freeze({
  hp: Object.freeze({}),
  sp: Object.freeze({}),
  hpLabels: Object.freeze({}),
  spLabels: Object.freeze({}),
});

export const EEE_PLACEMENT_HP_OVERRIDES = Object.freeze({
  [PLACEMENT_COMBINATIONS.STANDARD]: {},
});

export const EEE_PROGRAM_META = Object.freeze({
  major: "EEE",
  curriculum: "BSEEE V3",
  shortName: "Electrical and Electronic Engineering (EEE)",
  title: "Bachelor of Science in Electrical and Electronic Engineering (EEE)",
  settingsTitle: "B.Sc. in Electrical & Electronic Engineering (EEE)",
  department: "Department of Electrical and Electronic Engineering",
  totalSemesters: 12,
  gedSlotCount: 4,
  electiveCount: 4,
  thesisCount: 3,
  usesPlacementChoice: false,
  summary:
    "12 Semesters (BSEEE V3) · 4 GED Elective Slots · 4 Program Electives · Core circuits, electronics, signals, and 3-term EEE 499 thesis sequence.",
  settingsSummary:
    "12 Semesters (BSEEE V3) · 4 GED Elective Slots · 4 Program Electives · Includes EEE 499P/D/C sequence.",
  electivePlaceholder: "EEE ___",
  electiveExample: "e.g. EEE 411",
  searchPlaceholder: "e.g. EEE 203",
  expectedSemesters: [
    "1",
    "2",
    "3 (RS)",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "11",
    "12",
  ],
});

/**
 * BSEEE V3 12-semester EEE curriculum sequence.
 */
export const EEE_PLACEMENT_SEQUENCES = Object.freeze({
  [PLACEMENT_COMBINATIONS.STANDARD]: {
    id: "eee-standard",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.STANDARD],
    semesters: [
      { sem: "1", courseIds: ["ENG101", "MAT110", "PHY111", "CHE110"] },
      { sem: "2", courseIds: ["EEE101", "MAT120", "PHY112", "EEE103"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["ENG102", "HUM103", "EMB101", "BNG103"] },
      { sem: "4", courseIds: ["EEE203", "MAT215", "STA201", "GENED_4"] },
      { sem: "5", courseIds: ["EEE205", "MAT216", "EEE221", "EEE282"] },
      { sem: "6", courseIds: ["EEE241", "EEE243", "EEE283", "GENED_6"] },
      { sem: "7", courseIds: ["EEE305", "EEE308", "EEE309", "EEE359"] },
      { sem: "8", courseIds: ["EEE321", "EEE341", "EEE369", "EEE382", "EEE383"] },
      { sem: "9", courseIds: ["EEE343", "EEE373", "EEE384", "GENED_9"] },
      { sem: "10", courseIds: ["EEE499P", "EEE385", "ELEC_1", "GENED_10"] },
      { sem: "11", courseIds: ["EEE499D", "ELEC_2", "ELEC_3"] },
      { sem: "12", courseIds: ["EEE499C", "ELEC_4"] },
    ],
  },
});
