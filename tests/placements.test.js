import test from "node:test";
import assert from "node:assert/strict";

import {
  MAJORS,
  MAJOR_LIST,
  PLACEMENT_COMBINATIONS,
  PLACEMENT_LABELS,
  PLACEMENT_LIST,
  getAllConfigPairs,
  getPlacementsForMajor,
  isValidMajorPlacementPair,
  majorUsesPlacementChoice,
  normalizeMajor,
  normalizePlacementCombination,
} from "../src/data/constants.js";
import {
  getAllCourseSequences,
  getCourseSequence,
  listAvailableConfigurations,
} from "../src/data/sequenceService.js";
import { validateAllAcademicData } from "../src/data/validateAcademicData.js";

test("all 13 major and placement configurations are registered and structurally valid", () => {
  const configs = listAvailableConfigurations();
  assert.equal(configs.length, 13);

  const allSeqs = getAllCourseSequences();
  assert.equal(allSeqs.length, 13);

  const validation = validateAllAcademicData();
  assert.equal(validation.allValid, true);
  assert.equal(validation.results.length, 13);
});

test("direct ENG102 placements omit ENG091/ENG101 and give ENG102 zero prerequisites", () => {
  const directEng102Placements = [
    PLACEMENT_COMBINATIONS.ENG102_MAT092,
    PLACEMENT_COMBINATIONS.ENG102_MAT110,
  ];

  for (const major of MAJOR_LIST.filter(majorUsesPlacementChoice)) {
    for (const placement of directEng102Placements) {
      const seq = getCourseSequence(major, placement);
      assert.equal(seq.courseMap.ENG091, undefined, `${seq.key} must not include ENG091`);
      assert.equal(seq.courseMap.ENG101, undefined, `${seq.key} must not include ENG101`);
      assert.ok(seq.courseMap.ENG102, `${seq.key} must include ENG102`);
      assert.deepEqual(
        seq.courseMap.ENG102.hp,
        [],
        `${seq.key} ENG102 must have empty hard prerequisites`,
      );
    }
  }
});

test("ENG091 and ENG101 placements enforce proper English prerequisite chains", () => {
  for (const major of MAJOR_LIST.filter(majorUsesPlacementChoice)) {
    for (const matSuffix of ["MAT092", "MAT110"]) {
      const eng091Seq = getCourseSequence(major, `ENG091_${matSuffix}`);
      assert.ok(eng091Seq.courseMap.ENG091);
      assert.equal(eng091Seq.courseMap.ENG091.credits, 0);
      assert.equal(eng091Seq.courseMap.ENG091.creditVerified, true);
      assert.deepEqual(eng091Seq.courseMap.ENG101.hp, ["ENG091"]);
      assert.deepEqual(eng091Seq.courseMap.ENG102.hp, ["ENG101"]);

      const eng101Seq = getCourseSequence(major, `ENG101_${matSuffix}`);
      assert.equal(eng101Seq.courseMap.ENG091, undefined);
      assert.ok(eng101Seq.courseMap.ENG101);
      assert.deepEqual(eng101Seq.courseMap.ENG101.hp, []);
      assert.deepEqual(eng101Seq.courseMap.ENG102.hp, ["ENG101"]);
    }
  }
});

test("MAT092 vs MAT110 placements properly configure math prerequisites", () => {
  for (const major of MAJOR_LIST.filter(majorUsesPlacementChoice)) {
    for (const engPrefix of ["ENG091", "ENG101", "ENG102"]) {
      const mat092Seq = getCourseSequence(major, `${engPrefix}_MAT092`);
      assert.ok(mat092Seq.courseMap.MAT092);
      assert.equal(mat092Seq.courseMap.MAT092.credits, 0);
      assert.equal(mat092Seq.courseMap.MAT092.creditVerified, true);
      assert.deepEqual(mat092Seq.courseMap.MAT110.hp, ["MAT092"]);

      const mat110Seq = getCourseSequence(major, `${engPrefix}_MAT110`);
      assert.equal(mat110Seq.courseMap.MAT092, undefined);
      assert.ok(mat110Seq.courseMap.MAT110);
      assert.deepEqual(mat110Seq.courseMap.MAT110.hp, []);
    }
  }
});

test("all 13 configurations preserve program credit and prerequisite invariants", () => {
  for (const { major, placementCombination: placement } of getAllConfigPairs()) {
    const seq = getCourseSequence(major, placement);
    if (major === MAJORS.CS || major === MAJORS.CSE) {
      assert.equal(seq.courseMap.CSE400.credits, 4);
      assert.equal(seq.courseMap.CSE400.creditVerified, true);
      assert.equal(seq.courseMap.CSE400.creditSource, "confirmed_by_project_owner");

      assert.deepEqual(seq.courseMap.CSE260.hp, []);
      assert.deepEqual(seq.courseMap.CSE260.sp, []);

      assert.equal(seq.semesters.length, major === MAJORS.CS ? 11 : 12);
    } else if (major === MAJORS.EEE) {
      assert.equal(seq.semesters.length, 12);
      assert.equal(seq.semesters[1].sem, "2");
      assert.equal(seq.semesters[1].isRS, false);
      assert.equal(seq.semesters[2].sem, "3 (RS)");
      assert.equal(seq.semesters[2].isRS, true);
      assert.equal(seq.stats.totalNodes, 46);
      assert.equal(seq.electiveCount, 4);
      assert.equal(seq.hasPrerequisites, false);
      assert.equal(seq.programMeta.curriculum, "BSEEE V3");
    }
  }
});

test("EEE sequence matches BSEEE V3 structure with 46 nodes, verbatim lab codes, null credits/titles, and zero prerequisites", () => {
  const eee = getCourseSequence(MAJORS.EEE, PLACEMENT_COMBINATIONS.STANDARD);
  assert.equal(eee.key, "EEE+STANDARD");
  assert.equal(eee.hasPrerequisites, false);

  // Verbatim V3 course display codes including IL lab suffixes and split Sem 8 cells
  assert.equal(eee.courseMap.ENG101.code, "ENG 101");
  assert.equal(eee.courseMap.PHY111.code, "PHY 111 + PHY111IL");
  assert.equal(eee.courseMap.EEE101.code, "EEE 101 + EEE 101L");
  assert.equal(eee.courseMap.EEE103.code, "EEE 103 + EEE 103IL");
  assert.equal(eee.courseMap.EMB101.code, "EMB101");
  assert.equal(eee.courseMap.EEE282.code, "EEE282");
  assert.equal(eee.courseMap.GENED_4.code, "GED (Art, Humanities)");
  assert.equal(eee.courseMap.GENED_6.code, "GED (Social Science)");
  assert.equal(eee.courseMap.GENED_9.code, "GED (ECST)");
  assert.equal(
    eee.courseMap.GENED_10.code,
    "GED Open Elective (Art, Humanities / Social Science / ECST)",
  );
  assert.equal(eee.courseMap.EEE499P.code, "EEE 499P [Semester 1]");
  assert.equal(eee.courseMap.EEE499D.code, "EEE 499D [Semester 2]");
  assert.equal(eee.courseMap.EEE499C.code, "EEE 499C [Semester 3]");
  assert.equal(eee.courseMap.ELEC_1.code, "Program Elective I");
  assert.equal(eee.courseMap.ELEC_4.code, "Program Elective IV");

  // Semester layouts for key V3 semesters
  assert.deepEqual(
    eee.semesters[7].courses.map((c) => c.id),
    ["EEE321", "EEE341", "EEE369", "EEE382", "EEE383"],
  );
  assert.deepEqual(
    eee.semesters[9].courses.map((c) => c.id),
    ["EEE499P", "EEE385", "ELEC_1", "GENED_10"],
  );
  assert.deepEqual(
    eee.semesters[10].courses.map((c) => c.id),
    ["EEE499D", "ELEC_2", "ELEC_3"],
  );
  assert.deepEqual(
    eee.semesters[11].courses.map((c) => c.id),
    ["EEE499C", "ELEC_4"],
  );

  // Obsolete v4 nodes must not exist
  assert.equal(eee.courseMap.COMA_1, undefined);
  assert.equal(eee.courseMap.ELEC_5, undefined);
  assert.equal(eee.courseMap.EEE400, undefined);
  assert.equal(eee.courseMap.EEE401, undefined);
  assert.equal(eee.courseMap.EEE201, undefined);

  // V3 sheet prints no credits, titles, or prerequisites
  for (const course of Object.values(eee.courseMap)) {
    assert.equal(course.credits, null);
    assert.equal(course.creditVerified, false);
    assert.equal(course.title, null);
    assert.equal(course.titleVerified, false);
    assert.deepEqual(course.hp, []);
    assert.deepEqual(course.sp, []);
  }
});

test("major and placement normalization handles human-readable and hyphenated inputs", () => {
  assert.equal(normalizeMajor("cs"), "CS");
  assert.equal(normalizeMajor(" CSE "), "CSE");
  assert.equal(normalizeMajor("eee"), "EEE");
  assert.equal(normalizeMajor("UNKNOWN"), null);

  assert.equal(normalizePlacementCombination("ENG102 + MAT110"), "ENG102_MAT110");
  assert.equal(normalizePlacementCombination("cs-eng101-mat092"), "ENG101_MAT092");
  assert.equal(normalizePlacementCombination("cse-eng102-mat110"), "ENG102_MAT110");
  assert.equal(normalizePlacementCombination("Standard schedule"), "STANDARD");
  assert.equal(normalizePlacementCombination("eee-standard"), "STANDARD");
  assert.equal(normalizePlacementCombination("INVALID"), null);
});

test("per-major placement helpers isolate STANDARD to EEE and keep CS/CSE on ENG/MAT placements", () => {
  assert.equal(MAJORS.EEE, "EEE");
  assert.deepEqual(MAJOR_LIST, ["CS", "CSE", "EEE"]);
  assert.equal(PLACEMENT_COMBINATIONS.STANDARD, "STANDARD");
  assert.equal(PLACEMENT_LABELS.STANDARD, "Standard schedule");

  assert.deepEqual(getPlacementsForMajor(MAJORS.CS), PLACEMENT_LIST);
  assert.deepEqual(getPlacementsForMajor(MAJORS.CSE), PLACEMENT_LIST);
  assert.deepEqual(getPlacementsForMajor(MAJORS.EEE), ["STANDARD"]);
  assert.deepEqual(getPlacementsForMajor("UNKNOWN"), []);

  assert.equal(majorUsesPlacementChoice(MAJORS.CS), true);
  assert.equal(majorUsesPlacementChoice(MAJORS.CSE), true);
  assert.equal(majorUsesPlacementChoice(MAJORS.EEE), false);

  // CS and CSE allow the 6 ENG/MAT placements and reject STANDARD
  for (const major of [MAJORS.CS, MAJORS.CSE]) {
    for (const p of PLACEMENT_LIST) {
      assert.equal(isValidMajorPlacementPair(major, p), true);
    }
    assert.equal(isValidMajorPlacementPair(major, PLACEMENT_COMBINATIONS.STANDARD), false);
    assert.throws(() => getCourseSequence(major, PLACEMENT_COMBINATIONS.STANDARD));
  }

  // EEE allows ONLY STANDARD and rejects every ENG/MAT placement
  assert.equal(isValidMajorPlacementPair(MAJORS.EEE, PLACEMENT_COMBINATIONS.STANDARD), true);
  assert.equal(isValidMajorPlacementPair("eee", "Standard schedule"), true);
  for (const p of PLACEMENT_LIST) {
    assert.equal(isValidMajorPlacementPair(MAJORS.EEE, p), false);
    assert.throws(() => getCourseSequence(MAJORS.EEE, p));
  }

  const pairs = getAllConfigPairs();
  assert.equal(pairs.length, 13);
  assert.equal(pairs.some((p) => p.key === "EEE+STANDARD"), true);
  assert.equal(pairs.some((p) => p.key === "CSE+STANDARD"), false);
});
