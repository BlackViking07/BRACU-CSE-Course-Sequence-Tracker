import { PLACEMENT_COMBINATIONS, PLACEMENT_LABELS } from "./constants.js";

/**
 * CSE Program Hard (hp) and Soft (sp) prerequisites.
 * Matches /public/assets/aistudio/bracu_cse_course_sequence_explorer_c3e92a5d.html.
 */
export const CSE_PREREQUISITES = Object.freeze({
  hp: Object.freeze({
    CSE111: ["CSE110"],
    CSE220: ["CSE111", "CSE230"],
    CSE221: ["CSE220"],
    CSE321: ["CSE221"],
    CSE370: ["CSE221"],
    CSE422: ["CSE221"],
    CSE331: ["CSE221"],
    CSE420: ["CSE221", "CSE331", "CSE341"],
    CSE470: ["CSE370"],
    CSE471: ["CSE370"],
    PHY112: ["PHY111"],
    ENG101: ["ENG091"],
    ENG102: ["ENG101"],
    ENG103: ["ENG102"],
    MAT110: ["MAT092"],
    MAT120: ["MAT110"],
    MAT216: ["MAT120"],
    MAT215: ["MAT216"],
    CSE330: ["MAT216"],
    CSE423: ["MAT216"],
    CSE251: ["CSE250"],
    // CSE260 has no prerequisites (hp: [], sp: []) per approved curriculum correction
    CSE350: ["CSE251"],
    CSE341: ["CSE321", "CSE340"],
    CSE360: ["CSE341"],
    CSE460: ["CSE260"],
    CSE461: ["CSE341"],
    CSE490: ["CSE460"],
    PRE_THESIS_2: ["PRE_THESIS_1"],
    CSE400: ["PRE_THESIS_2"],
  }),
  sp: Object.freeze({
    CSE250: ["PHY112"],
    CSE340: ["CSE260"],
    CSE421: ["CSE320"],
    CSE400_EXP: ["CSE400"],
  }),
  hpLabels: Object.freeze({
    CSE220: "CSE111+230",
    CSE341: "CSE321+340",
    CSE420: "CSE221+331+341",
  }),
  spLabels: Object.freeze({
    CSE250: "PHY112",
  }),
});

/**
 * Placement-specific HP overrides when foundation courses are placed out of.
 */
export const CSE_PLACEMENT_HP_OVERRIDES = Object.freeze({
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

export const CSE_PROGRAM_META = Object.freeze({
  major: "CSE",
  shortName: "Computer Science and Engineering (CSE)",
  title: "Bachelor of Science in Computer Science and Engineering (CSE)",
  settingsTitle: "B.Sc. in Computer Science & Engineering (CSE)",
  department: "Department of Computer Science & Engineering",
  totalSemesters: 12,
  electiveCount: 2,
  usesPlacementChoice: true,
  summary:
    "12 Semesters · 2 Program Electives. Combines software engineering with hardware, digital logic, circuits, and embedded systems.",
  settingsSummary:
    "12 Semesters · 2 Program Electives · Includes hardware & systems courses (CSE250–CSE490).",
  electivePlaceholder: "CSE ___",
  electiveExample: "e.g. CSE425",
  searchPlaceholder: "e.g. CSE420",
  expectedSemesters: ["1", "2", "3 (RS)", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
});

/**
 * All 6 CSE semester-wise placement sequences matching
 * /public/assets/aistudio/bracu_cse_course_sequence_explorer_c3e92a5d.html.
 */
export const CSE_PLACEMENT_SEQUENCES = Object.freeze({
  [PLACEMENT_COMBINATIONS.ENG091_MAT092]: {
    id: "cse-eng091-mat092",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG091_MAT092],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT092", "ENG091", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "ENG101", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG102", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "STA201", "CSE250", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT110", "CSE251", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "MAT120", "CSE260", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT216", "CSE340", "GENED_7"] },
      { sem: "8", courseIds: ["CSE422", "MAT215", "CSE341", "CSE350", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE331", "CSE330", "CSE460", "CSE320", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["CSE420", "CSE423", "CSE461", "CSE421", "CSE400"] },
      { sem: "11", courseIds: ["CSE470", "CSE471", "CSE490"] },
      { sem: "12", courseIds: ["ELEC_1", "ELEC_2", "GENED_12", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG091_MAT110]: {
    id: "cse-eng091-mat110",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG091_MAT110],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT110", "ENG091", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "ENG101", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG102", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "MAT120", "CSE250", "STA201"] },
      { sem: "5", courseIds: ["CSE221", "MAT216", "CSE251", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "CSE330", "CSE260", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT215", "CSE340", "CSE350"] },
      { sem: "8", courseIds: ["CSE422", "CSE320", "CSE341", "GENED_8", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE331", "CSE360", "CSE460", "GENED_9", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["CSE420", "CSE421", "CSE461", "CSE423", "CSE400"] },
      { sem: "11", courseIds: ["CSE470", "CSE471", "CSE490"] },
      { sem: "12", courseIds: ["ELEC_1", "ELEC_2", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG101_MAT092]: {
    id: "cse-eng101-mat092",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG101_MAT092],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT092", "ENG101", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "GENED_2", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG102", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "STA201", "CSE250", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT110", "CSE251", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "MAT120", "CSE260", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT216", "CSE340", "CSE350"] },
      { sem: "8", courseIds: ["CSE422", "MAT215", "CSE341", "GENED_8", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE331", "CSE330", "CSE460", "CSE320", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["CSE420", "CSE423", "CSE461", "CSE421", "CSE400"] },
      { sem: "11", courseIds: ["CSE470", "CSE471", "CSE490"] },
      { sem: "12", courseIds: ["ELEC_1", "ELEC_2", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG101_MAT110]: {
    id: "cse-eng101-mat110",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG101_MAT110],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT110", "ENG101", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "STA201", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG102", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "MAT120", "CSE250", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT216", "CSE251", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "CSE330", "CSE260", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT215", "CSE340", "CSE350"] },
      { sem: "8", courseIds: ["CSE422", "CSE320", "CSE341", "GENED_8", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE331", "CSE360", "CSE460", "GENED_9", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["CSE420", "CSE421", "CSE461", "CSE423", "CSE400"] },
      { sem: "11", courseIds: ["CSE470", "CSE471", "CSE490"] },
      { sem: "12", courseIds: ["ELEC_1", "ELEC_2", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG102_MAT092]: {
    id: "cse-eng102-mat092",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG102_MAT092],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT092", "ENG102", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "GENED_2", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG103", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "STA201", "CSE250", "GENED_4"] },
      { sem: "5", courseIds: ["CSE221", "MAT110", "CSE251", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "MAT120", "CSE260", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT216", "CSE340", "CSE350"] },
      { sem: "8", courseIds: ["CSE422", "MAT215", "CSE341", "GENED_8", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE331", "CSE330", "CSE460", "CSE320", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["CSE420", "CSE423", "CSE461", "CSE421", "CSE400"] },
      { sem: "11", courseIds: ["CSE470", "CSE471", "CSE490"] },
      { sem: "12", courseIds: ["ELEC_1", "ELEC_2", "CSE400_EXP"] },
    ],
  },

  [PLACEMENT_COMBINATIONS.ENG102_MAT110]: {
    id: "cse-eng102-mat110",
    label: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG102_MAT110],
    semesters: [
      { sem: "1", courseIds: ["CSE110", "MAT110", "ENG102", "PHY111"] },
      { sem: "2", courseIds: ["CSE111", "CSE230", "GENED_2", "PHY112"] },
      { sem: "3 (RS)", isRS: true, courseIds: ["BNG103", "DEV101", "ENG103", "HUM103"] },
      { sem: "4", courseIds: ["CSE220", "MAT120", "CSE250", "STA201"] },
      { sem: "5", courseIds: ["CSE221", "MAT216", "CSE251", "GENED_5"] },
      { sem: "6", courseIds: ["CSE321", "CSE330", "CSE260", "GENED_6"] },
      { sem: "7", courseIds: ["CSE370", "MAT215", "CSE340", "CSE350"] },
      { sem: "8", courseIds: ["CSE422", "CSE320", "CSE341", "GENED_8", "PRE_THESIS_1"] },
      { sem: "9", courseIds: ["CSE331", "CSE360", "CSE460", "GENED_9", "PRE_THESIS_2"] },
      { sem: "10", courseIds: ["CSE420", "CSE421", "CSE461", "CSE423", "CSE400"] },
      { sem: "11", courseIds: ["CSE470", "CSE471", "CSE490"] },
      { sem: "12", courseIds: ["ELEC_1", "ELEC_2", "CSE400_EXP"] },
    ],
  },
});
