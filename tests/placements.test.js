import test from "node:test";
import assert from "node:assert/strict";

import {
  MAJORS,
  MAJOR_LIST,
  PLACEMENT_COMBINATIONS,
  PLACEMENT_LIST,
  normalizeMajor,
  normalizePlacementCombination,
} from "../src/data/constants.js";
import {
  getAllCourseSequences,
  getCourseSequence,
  listAvailableConfigurations,
} from "../src/data/sequenceService.js";
import { validateAllAcademicData } from "../src/data/validateAcademicData.js";

test("all 12 major and placement configurations are registered and structurally valid", () => {
  const configs = listAvailableConfigurations();
  assert.equal(configs.length, 12);

  const allSeqs = getAllCourseSequences();
  assert.equal(allSeqs.length, 12);

  const validation = validateAllAcademicData();
  assert.equal(validation.allValid, true);
  assert.equal(validation.results.length, 12);
});

test("direct ENG102 placements omit ENG091/ENG101 and give ENG102 zero prerequisites", () => {
  const directEng102Placements = [
    PLACEMENT_COMBINATIONS.ENG102_MAT092,
    PLACEMENT_COMBINATIONS.ENG102_MAT110,
  ];

  for (const major of MAJOR_LIST) {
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
  for (const major of MAJOR_LIST) {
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
  for (const major of MAJOR_LIST) {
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

test("all 12 configurations preserve confirmed CSE400 4-credit rule and CSE260 no-prereq rule", () => {
  for (const major of MAJOR_LIST) {
    for (const placement of PLACEMENT_LIST) {
      const seq = getCourseSequence(major, placement);
      assert.equal(seq.courseMap.CSE400.credits, 4);
      assert.equal(seq.courseMap.CSE400.creditVerified, true);
      assert.equal(seq.courseMap.CSE400.creditSource, "confirmed_by_project_owner");

      assert.deepEqual(seq.courseMap.CSE260.hp, []);
      assert.deepEqual(seq.courseMap.CSE260.sp, []);

      if (major === MAJORS.CS) {
        assert.equal(seq.semesters.length, 11);
      } else {
        assert.equal(seq.semesters.length, 12);
      }
    }
  }
});

test("major and placement normalization handles human-readable and hyphenated inputs", () => {
  assert.equal(normalizeMajor("cs"), "CS");
  assert.equal(normalizeMajor(" CSE "), "CSE");
  assert.equal(normalizeMajor("EEE"), null);

  assert.equal(normalizePlacementCombination("ENG102 + MAT110"), "ENG102_MAT110");
  assert.equal(normalizePlacementCombination("cs-eng101-mat092"), "ENG101_MAT092");
  assert.equal(normalizePlacementCombination("cse-eng102-mat110"), "ENG102_MAT110");
  assert.equal(normalizePlacementCombination("INVALID"), null);
});
