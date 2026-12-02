import test from "node:test";
import assert from "node:assert/strict";

import { getCourseSequence } from "../src/data/sequenceService.js";
import {
  explainCourseEligibility,
  getCourseStateFlags,
  toggleCourseCompletion,
} from "../src/ui/courseHelpers.js";
import { createInitialAppState, getConfigState } from "../src/ui/storage.js";

function makeFreshState(major = "CSE", placement = "ENG091_MAT092") {
  const appState = createInitialAppState();
  appState.onboardingCompleted = true;
  appState.major = major;
  appState.placement = placement;
  const sequence = getCourseSequence(major, placement);
  const configState = getConfigState(appState, major, placement);
  return { sequence, configState };
}

test("hard prerequisites block unlocking until all HPs are completed", () => {
  const { sequence, configState } = makeFreshState("CSE", "ENG091_MAT092");

  // CSE111 requires CSE110
  const locked = toggleCourseCompletion("CSE111", true, sequence, configState);
  assert.equal(locked.ok, false);
  assert.equal(locked.reason, "hard_prereq_unmet");
  assert.deepEqual(locked.missingIds, ["CSE110"]);
  assert.equal(configState.done.CSE111, undefined);

  // Completing CSE110 unlocks CSE111
  assert.equal(toggleCourseCompletion("CSE110", true, sequence, configState).ok, true);
  assert.equal(toggleCourseCompletion("CSE111", true, sequence, configState).ok, true);
  assert.equal(configState.done.CSE111, true);

  // CSE220 requires BOTH CSE111 and CSE230
  const partialBlock = toggleCourseCompletion("CSE220", true, sequence, configState);
  assert.equal(partialBlock.ok, false);
  assert.deepEqual(partialBlock.missingIds, ["CSE230"]);

  assert.equal(toggleCourseCompletion("CSE230", true, sequence, configState).ok, true);
  assert.equal(toggleCourseCompletion("CSE220", true, sequence, configState).ok, true);
});

test("CSE260 has no prerequisites and is immediately available", () => {
  const { sequence, configState } = makeFreshState("CSE", "ENG091_MAT092");
  const cse260 = sequence.courseMap.CSE260;

  assert.ok(cse260);
  assert.deepEqual(cse260.hp, []);
  assert.deepEqual(cse260.sp, []);

  const flags = getCourseStateFlags(cse260, sequence, configState, null);
  assert.equal(flags.isLocked, false);
  assert.equal(flags.isReady, true);
  assert.equal(flags.hasSoftWarning, false);

  const explanation = explainCourseEligibility(cse260, sequence, configState);
  assert.equal(explanation.statusTone, "available");
  assert.equal(explanation.spWarningText, null);

  const toggled = toggleCourseCompletion("CSE260", true, sequence, configState);
  assert.equal(toggled.ok, true);
});

test("soft prerequisites produce advisories without blocking completion", () => {
  const { sequence, configState } = makeFreshState("CSE", "ENG091_MAT092");
  const cse250 = sequence.courseMap.CSE250;

  // CSE250 has sp: ["PHY112"] and hp: []
  assert.deepEqual(cse250.hp, []);
  assert.deepEqual(cse250.sp, ["PHY112"]);

  const flags = getCourseStateFlags(cse250, sequence, configState, null);
  assert.equal(flags.isLocked, false);
  assert.equal(flags.isReady, true);
  assert.equal(flags.hasSoftWarning, true);

  const explanation = explainCourseEligibility(cse250, sequence, configState);
  assert.equal(explanation.statusTone, "available");
  assert.match(explanation.spWarningText, /PHY112/);

  assert.equal(toggleCourseCompletion("CSE250", true, sequence, configState).ok, true);
});

test("unchecking an upstream course cascades to all dependent completed courses", () => {
  const { sequence, configState } = makeFreshState("CSE", "ENG101_MAT110");

  // Complete chain: CSE110 -> CSE111 -> (with CSE230) CSE220 -> CSE221 -> CSE321
  for (const id of ["CSE110", "CSE111", "CSE230", "CSE220", "CSE221", "CSE321"]) {
    assert.equal(toggleCourseCompletion(id, true, sequence, configState).ok, true);
  }

  const res = toggleCourseCompletion("CSE110", false, sequence, configState);
  assert.equal(res.ok, true);
  assert.equal(res.reason, "unchecked");

  for (const dependentId of ["CSE111", "CSE220", "CSE221", "CSE321"]) {
    assert.ok(
      res.cascadedIds.includes(dependentId),
      `Expected ${dependentId} to cascade when CSE110 is unchecked`,
    );
    assert.equal(configState.done[dependentId], undefined);
  }

  // Unrelated CSE230 must remain completed
  assert.equal(configState.done.CSE230, true);
});

test("waiving a foundation course satisfies downstream hard prerequisites", () => {
  const { sequence, configState } = makeFreshState("CS", "ENG091_MAT092");

  assert.equal(toggleCourseCompletion("ENG101", true, sequence, configState).ok, false);
  configState.waived.ENG091 = true;

  assert.equal(toggleCourseCompletion("ENG101", true, sequence, configState).ok, true);
  assert.equal(toggleCourseCompletion("ENG102", true, sequence, configState).ok, true);
});

test("EEE BSEEE V3 has zero prerequisite edges so all 46 courses start available and toggle freely without cascades", () => {
  const { sequence, configState } = makeFreshState("EEE", "STANDARD");
  const allCourses = Object.values(sequence.courseMap);
  assert.equal(allCourses.length, 46);
  assert.equal(sequence.hasPrerequisites, false);

  for (const course of allCourses) {
    assert.deepEqual(course.hp, []);
    assert.deepEqual(course.sp, []);
    const flags = getCourseStateFlags(course, sequence, configState, null);
    assert.equal(flags.isLocked, false);
    assert.equal(flags.isReady, true);
    assert.equal(flags.hasSoftWarning, false);

    const explanation = explainCourseEligibility(course, sequence, configState);
    assert.equal(explanation.statusTone, "available");
    assert.equal(explanation.spWarningText, null);
  }

  // Completing upper-level / thesis nodes directly succeeds without prior courses
  assert.equal(toggleCourseCompletion("EEE499C", true, sequence, configState).ok, true);
  assert.equal(toggleCourseCompletion("EEE499P", true, sequence, configState).ok, true);
  assert.equal(toggleCourseCompletion("EEE373", true, sequence, configState).ok, true);
  assert.equal(toggleCourseCompletion("ENG101", true, sequence, configState).ok, true);

  // Unchecking any course produces zero cascades
  const uncheck = toggleCourseCompletion("ENG101", false, sequence, configState);
  assert.equal(uncheck.ok, true);
  assert.deepEqual(uncheck.cascadedIds, []);
  assert.equal(configState.done.EEE499C, true);
  assert.equal(configState.done.EEE499P, true);
  assert.equal(configState.done.EEE373, true);
});

