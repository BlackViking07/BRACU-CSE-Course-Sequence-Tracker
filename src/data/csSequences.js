import { PLACEMENT_COMBINATIONS, PLACEMENT_LABELS } from "./constants.js";

/**
 * CS Program Hard (hp) and Soft (sp) prerequisites.
 * Kept separate from CSE and separate from semester placement arrays.
 */
export const CS_PREREQUISITES = Object.freeze({
  hp: Object.freeze({
    CSE111: ["CSE110"],
    CSE220: ["CSE111", "CSE230"],
    CSE221: ["CSE220"],
    CSE321: ["CSE221"],
    CSE331: ["CSE221"],
    CSE370: ["CSE221"],
    CSE422: ["CSE221"],
    CSE420: ["CSE221", "CSE331", "CSE340"],
    CSE470: ["CSE370"],
    PHY112: ["PHY111"],
    ENG101: ["ENG091"],
    ENG102: ["ENG101"],
    ENG103: ["ENG102"],
    MAT110: ["MAT092"],
    MAT120: ["MAT110"],
    MAT215: ["MAT120"],
    MAT216: ["MAT215"],
    CSE330: ["MAT120"],
    CSE423: ["MAT215"],
    PRE_THESIS_2: ["PRE_THESIS_1"],
    CSE400: ["PRE_THESIS_2"],
  }),
  sp: Object.freeze({
    CSE340: ["CSE260"],
    CSE400_EXP: ["CSE400"],
  }),
  hpLabels: Object.freeze({
    CSE220: "CSE111+230",
    CSE420: "CSE221+331+340",
  }),
  spLabels: Object.freeze({}),
});

/**
 * Placement-specific HP overrides when a student places directly out of
 * foundation courses (so waived foundations are not required as HPs).
 */
export const CS_PLACEMENT_HP_OVERRIDES = Object.freeze({
  [PLACEMENT_COMBINATIONS.ENG091_MAT092]: {},
  [PLACEMENT_COMBINATIONS.ENG091_MAT110]: {
    MAT110: [],
  },
  [PLACEMENT_COMBINATIONS.ENG101_MAT092]: {
    ENG101: [],
  },
  [PLACEMENT_COMBINATIONS.ENG101_MAT110]: {
    ENG101: [],
    MAT110: [],
  },
  [PLACEMENT_COMBINATIONS.ENG102_MAT092]: {
    ENG102: [],
  },
  [PLACEMENT_COMBINATIONS.ENG102_MAT110]: {
    ENG102: [],
    MAT110: [],
  },
});

export const CS_PROGRAM_META = Object.freeze({
  major: "CS",
  shortName: "Computer Science (CS)",
  title: "Bachelor of Science in Computer Science (CS)",
  settingsTitle: "B.Sc. in Computer Science (CS)",
  department: "Department of Computer Science & Engineering",
  totalSemesters: 11,
  electiveCount: 7,
  usesPlacementChoice: true,
  summary:
    "11 Semesters · 7 Program Electives. Focuses on algorithms, software systems, theory, and mathematical modeling.",
  settingsSummary:
    "11 Semesters · 7 Program Electives · Software & theoretical focus (MAT215 before MAT216).",
  electivePlaceholder: "CS / CSE ___",
  electiveExample: "e.g. CSE425",
  searchPlaceholder: "e.g. CSE420",
  expectedSemesters: ["1", "2", "3 (RS)", "4", "5", "6", "7", "8", "9", "10", "11"],
});

/**
 * All 6 CS semester-wise placement sequences matching
 * /public/assets/aistudio/bracu_cs_course_sequence_explorer_2719b5d5.html.
 */
export const CS_PLACEMENT_SEQUENCES = Object.freeze({
  [PLACEMENT_COMBINATIONS.ENG091_MAT092]: {
    id: "cs-eng091-mat092",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG091_MAT092],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT092", "ENG091", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "ENG101", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG102", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "STA201", "CSE260", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT110", "CSE340", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "MAT120", "CSE331", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT215", "CSE420", "GENED_7"] },
      { sem: "8", courseIds: ["CSE422", "CSE330", "MAT216", "GENED_8", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE470", "CSE423", "ELEC_1", "ELEC_2", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["ELEC_3", "ELEC_4", "CSE421", "CSE400"] },
      { sem: "11", courseIds: ["ELEC_5", "ELEC_6", "ELEC_7", "GENED_11", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG091_MAT110]: {
    id: "cs-eng091-mat110",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG091_MAT110],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT110", "ENG091", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "ENG101", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG102", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "MAT120", "CSE260", "STA201"] },
      { sem: "5", courseIds: ["CSE221", "MAT215", "CSE340", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "CSE330", "CSE331", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT216", "CSE420", "GENED_7"] },
      { sem: "8", courseIds: ["CSE422", "CSE423", "ELEC_1", "ELEC_2", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE470", "CSE421", "ELEC_3", "GENED_9", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["ELEC_4", "ELEC_5", "GENED_10", "CSE400"] },
      { sem: "11", courseIds: ["ELEC_6", "ELEC_7", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG101_MAT092]: {
    id: "cs-eng101-mat092",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG101_MAT092],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT092", "ENG101", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "GENED_2", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG102", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "STA201", "CSE260", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT110", "CSE340", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "MAT120", "CSE331", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT215", "CSE420", "GENED_7"] },
      { sem: "8", courseIds: ["CSE422", "CSE330", "MAT216", "ELEC_1", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE470", "CSE423", "ELEC_2", "ELEC_3", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["CSE421", "ELEC_4", "ELEC_5", "CSE400"] },
      { sem: "11", courseIds: ["ELEC_6", "ELEC_7", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG101_MAT110]: {
    id: "cs-eng101-mat110",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG101_MAT110],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT110", "ENG101", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "STA201", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG102", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "MAT120", "CSE260", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT215", "CSE340", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "CSE330", "CSE331", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT216", "CSE420", "GENED_7"] },
      { sem: "8", courseIds: ["CSE422", "CSE423", "ELEC_1", "ELEC_2", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE470", "CSE421", "ELEC_3", "ELEC_4", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["ELEC_5", "ELEC_6", "GENED_10", "CSE400"] },
      { sem: "11", courseIds: ["ELEC_7", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG102_MAT092]: {
    id: "cs-eng102-mat092",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG102_MAT092],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT092", "ENG102", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "GENED_2", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG103", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "STA201", "CSE260", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT110", "CSE340", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "MAT120", "CSE331", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT215", "CSE420", "GENED_7"] },
      { sem: "8", courseIds: ["CSE422", "CSE330", "MAT216", "ELEC_1", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE470", "CSE423", "ELEC_2", "ELEC_3", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["CSE421", "ELEC_4", "ELEC_5", "CSE400"] },
      { sem: "11", courseIds: ["ELEC_6", "ELEC_7", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG102_MAT110]: {
    id: "cs-eng102-mat110",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG102_MAT110],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT110", "ENG102", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "STA201", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG103", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "MAT120", "CSE260", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT215", "CSE340", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "CSE330", "CSE331", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT216", "CSE420", "GENED_7"] },
      { sem: "8", courseIds: ["CSE422", "CSE423", "ELEC_1", "ELEC_2", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE470", "CSE421", "ELEC_3", "ELEC_4", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["ELEC_5", "ELEC_6", "GENED_10", "CSE400"] },
      { sem: "11", courseIds: ["ELEC_7", "CSE400_EXP"] },
    ],
  },
});
