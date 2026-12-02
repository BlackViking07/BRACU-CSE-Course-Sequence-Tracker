import test from "node:test";
import assert from "node:assert/strict";

import { getCourseSequence } from "../src/data/sequenceService.js";
import { toggleCourseCompletion } from "../src/ui/courseHelpers.js";
import {
  addCourseToPlan,
  addPlannedSemester,
  checkCoursePlanEligibility,
  computeOverallPlanStats,
  computeSemesterPlanStats,
  ensurePlanState,
  moveCourseInPlan,
  reconcilePlanWithPrerequisites,
  removeCourseFromPlan,
  removePlannedSemester,
} from "../src/ui/plannerHelpers.js";
import { createInitialAppState, getConfigState } from "../src/ui/storage.js";

function setupPlanner(major = "CSE", placement = "ENG101_MAT110") {
  const appState = createInitialAppState();
  appState.onboardingCompleted = true;
  appState.major = major;
  appState.placement = placement;
  const sequence = getCourseSequence(major, placement);
  const configState = getConfigState(appState, major, placement);
  const plan = ensurePlanState(configState);
  return { sequence, configState, plan };
}

test("planner enforces hard prerequisites in strictly earlier semesters and treats soft prereqs as warnings", () => {
  const { sequence, configState, plan } = setupPlanner("CSE", "ENG101_MAT110");

  // CSE111 blocked when CSE110 is neither done nor planned earlier
  const blockedMissing = addCourseToPlan("CSE111", 0, plan, sequence, configState);
  assert.equal(blockedMissing.ok, false);
  assert.match(blockedMissing.reason, /CSE110/);

  // Plan CSE110 in Sem 0
  assert.equal(addCourseToPlan("CSE110", 0, plan, sequence, configState).ok, true);

  // CSE111 still blocked in SAME semester (Sem 0)
  const blockedSameSem = addCourseToPlan("CSE111", 0, plan, sequence, configState);
  assert.equal(blockedSameSem.ok, false);
  assert.match(blockedSameSem.reason, /same semester/i);

  // CSE111 allowed in Sem 1 (strictly later than Sem 0)
  assert.equal(addCourseToPlan("CSE111", 1, plan, sequence, configState).ok, true);

  // Moving CSE111 earlier to Sem 0 is blocked
  const moveBlocked = moveCourseInPlan("CSE111", 0, plan, sequence, configState);
  assert.equal(moveBlocked.ok, false);

  // Soft prerequisite (CSE250 -> sp: ["PHY112"]) is non-blocking with warning
  const spAdd = addCourseToPlan("CSE250", 0, plan, sequence, configState);
  assert.equal(spAdd.ok, true);
  assert.ok(spAdd.spWarnings.length > 0);
  assert.match(spAdd.spWarnings[0], /PHY112/);

  // CSE260 has no prerequisites so it can be added immediately in Sem 0
  const check260 = checkCoursePlanEligibility(
    sequence.courseMap.CSE260,
    0,
    plan,
    sequence,
    configState,
  );
  assert.equal(check260.eligible, true);
  assert.equal(addCourseToPlan("CSE260", 0, plan, sequence, configState).ok, true);
});

test("planner credit stats count only verified numeric credits and flag unverified courses", () => {
  const { sequence, configState, plan } = setupPlanner("CS", "ENG101_MAT110");

  // Complete Pre-Thesis milestones so CSE400 (4 verified credits) can be planned
  assert.equal(toggleCourseCompletion("PRE_THESIS_1", true, sequence, configState).ok, true);
  assert.equal(toggleCourseCompletion("PRE_THESIS_2", true, sequence, configState).ok, true);

  assert.equal(addCourseToPlan("CSE400", 0, plan, sequence, configState).ok, true);
  const verifiedOnly = computeSemesterPlanStats(plan.semesters[0], sequence);
  assert.equal(verifiedOnly.courseCount, 1);
  assert.equal(verifiedOnly.verifiedCredits, 4);
  assert.equal(verifiedOnly.unverifiedCount, 0);
  assert.equal(verifiedOnly.creditSummaryText, "4 verified credits");

  // Adding unverified CSE110 shows verified + unverified without inventing a fake total
  assert.equal(addCourseToPlan("CSE110", 0, plan, sequence, configState).ok, true);
  const mixed = computeSemesterPlanStats(plan.semesters[0], sequence);
  assert.equal(mixed.courseCount, 2);
  assert.equal(mixed.verifiedCredits, 4);
  assert.equal(mixed.unverifiedCount, 1);
  assert.equal(
    mixed.creditSummaryText,
    "4 verified credits · 1 course with unverified credits",
  );

  // Semester with only unverified courses reports count with unverified credits (no fake 0/6 total)
  assert.equal(addCourseToPlan("CSE111", 1, plan, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("CSE230", 1, plan, sequence, configState).ok, true);
  const unverifiedOnly = computeSemesterPlanStats(plan.semesters[1], sequence);
  assert.equal(unverifiedOnly.courseCount, 2);
  assert.equal(unverifiedOnly.verifiedCredits, 0);
  assert.equal(unverifiedOnly.unverifiedCount, 2);
  assert.equal(unverifiedOnly.creditSummaryText, "2 courses with unverified credits");

  const overall = computeOverallPlanStats(plan, sequence);
  assert.equal(overall.totalCourses, 4);
  assert.equal(overall.totalVerifiedCredits, 4);
  assert.equal(overall.totalUnverifiedCourses, 3);
});

test("removing, deleting semester, or uncompleting an upstream dependency cascades planned courses", () => {
  const { sequence, configState, plan } = setupPlanner("CSE", "ENG101_MAT110");
  addPlannedSemester(plan); // now 4 semesters

  // Satisfy CSE230 so CSE220 depends cleanly on CSE111 -> CSE110
  assert.equal(toggleCourseCompletion("CSE230", true, sequence, configState).ok, true);

  assert.equal(addCourseToPlan("CSE110", 0, plan, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("CSE111", 1, plan, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("CSE220", 2, plan, sequence, configState).ok, true);

  // Remove CSE110 -> cascades CSE111 and CSE220
  const remCourse = removeCourseFromPlan("CSE110", plan, sequence, configState);
  assert.equal(remCourse.ok, true);
  assert.deepEqual(remCourse.cascadedIds, ["CSE111", "CSE220"]);
  assert.equal(plan.semesters[1].courseIds.length, 0);
  assert.equal(plan.semesters[2].courseIds.length, 0);

  // Re-plan with CSE110 completed, then uncomplete CSE110 -> reconcilePlanWithPrerequisites cascades
  assert.equal(toggleCourseCompletion("CSE110", true, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("CSE111", 0, plan, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("CSE220", 1, plan, sequence, configState).ok, true);
  assert.equal(toggleCourseCompletion("CSE110", false, sequence, configState).ok, true);
  const reconciled = reconcilePlanWithPrerequisites(plan, sequence, configState);
  assert.deepEqual(reconciled.cascadedIds, ["CSE111", "CSE220"]);

  // Deleting semester containing CSE110 cascades CSE111 in next semester
  assert.equal(addCourseToPlan("CSE110", 0, plan, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("CSE111", 1, plan, sequence, configState).ok, true);
  const remSem = removePlannedSemester(0, plan, sequence, configState);
  assert.equal(remSem.ok, true);
  assert.deepEqual(remSem.cascadedIds, ["CSE111"]);
});

test("EEE BSEEE V3 planner allows planning any course in any term and reports unverified credits transparently", () => {
  const { sequence, configState, plan } = setupPlanner("EEE", "STANDARD");
  addPlannedSemester(plan); // 4 terms

  const add101 = addCourseToPlan("EEE101", 0, plan, sequence, configState);
  assert.equal(add101.ok, true);
  assert.deepEqual(add101.spWarnings, []);

  const add499P = addCourseToPlan("EEE499P", 0, plan, sequence, configState);
  assert.equal(add499P.ok, true);
  assert.deepEqual(add499P.spWarnings, []);

  assert.equal(addCourseToPlan("ELEC_1", 1, plan, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("GENED_4", 1, plan, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("EEE382", 2, plan, sequence, configState).ok, true);
  assert.equal(addCourseToPlan("EEE383", 2, plan, sequence, configState).ok, true);

  const sem0Stats = computeSemesterPlanStats(plan.semesters[0], sequence);
  assert.equal(sem0Stats.courseCount, 2);
  assert.equal(sem0Stats.verifiedCredits, 0);
  assert.equal(sem0Stats.unverifiedCount, 2);
  assert.equal(sem0Stats.creditSummaryText, "2 courses with unverified credits");

  const overall = computeOverallPlanStats(plan, sequence);
  assert.equal(overall.totalCourses, 6);
  assert.equal(overall.totalVerifiedCredits, 0);
  assert.equal(overall.totalUnverifiedCourses, 6);

  // Removing EEE101 causes zero cascades under V3
  const remRes = removeCourseFromPlan("EEE101", plan, sequence, configState);
  assert.equal(remRes.ok, true);
  assert.deepEqual(remRes.cascadedIds, []);
  assert.equal(reconcilePlanWithPrerequisites(plan, sequence, configState).cascadedIds.length, 0);
});
