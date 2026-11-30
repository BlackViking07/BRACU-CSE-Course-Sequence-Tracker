/**
 * Separated course metadata catalogs for CS and CSE programs.
 *
 * Design rules:
 * - CS and CSE catalogs are kept strictly separate (courses are NOT merged across programs).
 * - Course codes, categories, and reference labels match the approved reference HTML files.
 * - `credits`: explicitly `0` where confirmed non-credit/deferred, `null` where unspecified in
 *   the reference HTMLs (no credit values are fabricated).
 * - `creditVerified` & `creditSource`: explicitly track credit provenance.
 */

export const CS_COURSE_CATALOG = Object.freeze({
  // Program Core (CS)
  CSE110: { id: "CSE110", code: "CSE110", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE111: { id: "CSE111", code: "CSE111", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE220: { id: "CSE220", code: "CSE220", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE221: { id: "CSE221", code: "CSE221", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE230: { id: "CSE230", code: "CSE230", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE260: { id: "CSE260", code: "CSE260", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE321: { id: "CSE321", code: "CSE321", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE330: { id: "CSE330", code: "CSE330", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE331: { id: "CSE331", code: "CSE331", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE340: { id: "CSE340", code: "CSE340", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE370: { id: "CSE370", code: "CSE370", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE420: { id: "CSE420", code: "CSE420", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE421: { id: "CSE421", code: "CSE421", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE422: { id: "CSE422", code: "CSE422", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE423: { id: "CSE423", code: "CSE423", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE470: { id: "CSE470", code: "CSE470", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },

  // School Core (CS)
  PHY112: { id: "PHY112", code: "PHY112", cat: "school", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  MAT120: { id: "MAT120", code: "MAT120", cat: "school", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  MAT215: { id: "MAT215", code: "MAT215", cat: "school", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  MAT216: { id: "MAT216", code: "MAT216", cat: "school", credits: null, creditVerified: false, creditSource: "reference_unspecified" },

  // GenEd (Non-credit) (CS)
  MAT092: { id: "MAT092", code: "MAT092 (Non-credit)", cat: "gened-nc", credits: 0, creditVerified: true, creditSource: "reference_non_credit", excludeFromTotal: true },
  ENG091: { id: "ENG091", code: "ENG091 (Non-credit)", cat: "gened-nc", credits: 0, creditVerified: true, creditSource: "reference_non_credit", excludeFromTotal: true },

  // GenEd (CS)
  ENG101: { id: "ENG101", code: "ENG101", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  ENG102: { id: "ENG102", code: "ENG102", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  ENG103: { id: "ENG103", code: "ENG103", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  PHY111: { id: "PHY111", code: "PHY111", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  BNG103: { id: "BNG103", code: "BNG103", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  DEV101: { id: "DEV101", code: "DEV101 / EMB101", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  HUM103: { id: "HUM103", code: "HUM103", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  STA201: { id: "STA201", code: "STA201", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  MAT110: { id: "MAT110", code: "MAT110", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  GENED_2: { id: "GENED_2", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_4: { id: "GENED_4", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_5: { id: "GENED_5", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_6: { id: "GENED_6", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_7: { id: "GENED_7", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_8: { id: "GENED_8", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_9: { id: "GENED_9", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_10: { id: "GENED_10", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_11: { id: "GENED_11", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },

  // Program Electives (7 slots in CS)
  ELEC_1: { id: "ELEC_1", code: "Elective I: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  ELEC_2: { id: "ELEC_2", code: "Elective II: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  ELEC_3: { id: "ELEC_3", code: "Elective III: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  ELEC_4: { id: "ELEC_4", code: "Elective IV: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  ELEC_5: { id: "ELEC_5", code: "Elective V: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  ELEC_6: { id: "ELEC_6", code: "Elective VI: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  ELEC_7: { id: "ELEC_7", code: "Elective VII: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },

  // Thesis / Capstone (CS)
  PRE_THESIS_1: { id: "PRE_THESIS_1", code: "Pre-Thesis I (Not a course)", cat: "thesis", credits: null, creditVerified: false, creditSource: "reference_milestone_not_a_course", isMilestone: true, excludeFromTotal: true },
  PRE_THESIS_2: { id: "PRE_THESIS_2", code: "Pre-Thesis II (Not a course)", cat: "thesis", credits: null, creditVerified: false, creditSource: "reference_milestone_not_a_course", isMilestone: true, excludeFromTotal: true, hidePrereqText: true },
  CSE400: { id: "CSE400", code: "Final Thesis CSE400", cat: "thesis", credits: 4, creditVerified: true, creditSource: "confirmed_by_project_owner", hidePrereqText: true },
  CSE400_EXP: { id: "CSE400_EXP", code: "(IF DEFERRED) Final Thesis CSE400", cat: "thesis", credits: 0, creditVerified: true, creditSource: "reference_deferred_excluded", excludeFromTotal: true, isOptionalDeferred: true, hidePrereqText: true },
});

export const CSE_COURSE_CATALOG = Object.freeze({
  // Program Core (CSE)
  CSE110: { id: "CSE110", code: "CSE110", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE111: { id: "CSE111", code: "CSE111", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE220: { id: "CSE220", code: "CSE220", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE221: { id: "CSE221", code: "CSE221", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE230: { id: "CSE230", code: "CSE230", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE250: { id: "CSE250", code: "CSE250", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE251: { id: "CSE251", code: "CSE251", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE260: { id: "CSE260", code: "CSE260", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE320: { id: "CSE320", code: "CSE320", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE321: { id: "CSE321", code: "CSE321", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE330: { id: "CSE330", code: "CSE330", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE331: { id: "CSE331", code: "CSE331", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE340: { id: "CSE340", code: "CSE340", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE341: { id: "CSE341", code: "CSE341", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE350: { id: "CSE350", code: "CSE350", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE360: { id: "CSE360", code: "CSE360", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE370: { id: "CSE370", code: "CSE370", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE420: { id: "CSE420", code: "CSE420", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE421: { id: "CSE421", code: "CSE421", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE422: { id: "CSE422", code: "CSE422", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE423: { id: "CSE423", code: "CSE423", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE460: { id: "CSE460", code: "CSE460", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE461: { id: "CSE461", code: "CSE461", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE470: { id: "CSE470", code: "CSE470", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE471: { id: "CSE471", code: "CSE471", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  CSE490: { id: "CSE490", code: "CSE490", cat: "program", credits: null, creditVerified: false, creditSource: "reference_unspecified" },

  // School Core (CSE)
  PHY112: { id: "PHY112", code: "PHY112", cat: "school", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  MAT120: { id: "MAT120", code: "MAT120", cat: "school", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  MAT215: { id: "MAT215", code: "MAT215", cat: "school", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  MAT216: { id: "MAT216", code: "MAT216", cat: "school", credits: null, creditVerified: false, creditSource: "reference_unspecified" },

  // GenEd (Non-credit) (CSE)
  MAT092: { id: "MAT092", code: "MAT092 (Non-credit)", cat: "gened-nc", credits: 0, creditVerified: true, creditSource: "reference_non_credit", excludeFromTotal: true },
  ENG091: { id: "ENG091", code: "ENG091 (Non-credit)", cat: "gened-nc", credits: 0, creditVerified: true, creditSource: "reference_non_credit", excludeFromTotal: true },

  // GenEd (CSE)
  ENG101: { id: "ENG101", code: "ENG101", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  ENG102: { id: "ENG102", code: "ENG102", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  ENG103: { id: "ENG103", code: "ENG103", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  PHY111: { id: "PHY111", code: "PHY111", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  BNG103: { id: "BNG103", code: "BNG103", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  DEV101: { id: "DEV101", code: "DEV101 / EMB101", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  HUM103: { id: "HUM103", code: "HUM103", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  STA201: { id: "STA201", code: "STA201", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  MAT110: { id: "MAT110", code: "MAT110", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified" },
  GENED_2: { id: "GENED_2", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_4: { id: "GENED_4", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_5: { id: "GENED_5", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_6: { id: "GENED_6", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_7: { id: "GENED_7", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_8: { id: "GENED_8", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_9: { id: "GENED_9", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  GENED_12: { id: "GENED_12", code: "GenEd Course", cat: "gened", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },

  // Program Electives (2 slots in CSE)
  ELEC_1: { id: "ELEC_1", code: "Elective I: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },
  ELEC_2: { id: "ELEC_2", code: "Elective II: CSE ...", cat: "elective", credits: null, creditVerified: false, creditSource: "reference_unspecified", editable: true },

  // Thesis / Capstone (CSE)
  PRE_THESIS_1: { id: "PRE_THESIS_1", code: "Pre-Thesis I (Not a course)", cat: "thesis", credits: null, creditVerified: false, creditSource: "reference_milestone_not_a_course", isMilestone: true, excludeFromTotal: true },
  PRE_THESIS_2: { id: "PRE_THESIS_2", code: "Pre-Thesis II (Not a course)", cat: "thesis", credits: null, creditVerified: false, creditSource: "reference_milestone_not_a_course", isMilestone: true, excludeFromTotal: true, hidePrereqText: true },
  CSE400: { id: "CSE400", code: "Final Thesis CSE400", cat: "thesis", credits: 4, creditVerified: true, creditSource: "confirmed_by_project_owner", hidePrereqText: true },
  CSE400_EXP: { id: "CSE400_EXP", code: "(IF DEFERRED) Final Thesis CSE400", cat: "thesis", credits: 0, creditVerified: true, creditSource: "reference_deferred_excluded", excludeFromTotal: true, isOptionalDeferred: true, hidePrereqText: true },
});
