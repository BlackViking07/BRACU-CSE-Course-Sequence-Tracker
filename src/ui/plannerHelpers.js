import { getCourseDisplayCode, isCourseDone } from "./courseHelpers.js";
import { createDefaultPlanState } from "./storage.js";

/**
 * Ensures configState.plan exists with at least one ordered semester slot.
 */
export function ensurePlanState(configState) {
  if (
    !configState.plan ||
    !Array.isArray(configState.plan.semesters) ||
    configState.plan.semesters.length === 0
  ) {
    configState.plan = createDefaultPlanState();
  }
  return configState.plan;
}

/**
 * Returns a Map<courseId, semesterIndex> for all currently planned courses.
 */
export function buildPlannedIndexMap(plan) {
  const map = new Map();
  (plan?.semesters || []).forEach((sem, idx) => {
    (sem.courseIds || []).forEach((cid) => {
      if (!map.has(cid)) {
        map.set(cid, idx);
      }
    });
  });
  return map;
}

/**
 * Evaluates whether `course` can be placed in `targetSemIndex` of `plan`.
 * - Hard prerequisites must be completed/waived OR planned in a strictly EARLIER semester (< targetSemIndex).
 * - Soft prerequisites generate non-blocking advisories when unmet.
 */
export function checkCoursePlanEligibility(
  course,
  targetSemIndex,
  plan,
  sequence,
  configState,
  { ignoreCurrentPlacement = false } = {},
) {
  if (!course) {
    return {
      eligible: false,
      status: "invalid",
      reason: "Course not found in current sequence.",
      missingHpReasons: [],
      spWarnings: [],
    };
  }

  if (isCourseDone(course.id, configState)) {
    return {
      eligible: false,
      status: "completed",
      reason: configState?.waived?.[course.id]
        ? "Already waived."
        : "Already completed.",
      missingHpReasons: [],
      spWarnings: [],
    };
  }

  const plannedMap = buildPlannedIndexMap(plan);
  const existingSemIdx = plannedMap.get(course.id);
  if (!ignoreCurrentPlacement && existingSemIdx !== undefined) {
    const existingLabel =
      plan.semesters[existingSemIdx]?.label || `Planned Sem ${existingSemIdx + 1}`;
    return {
      eligible: false,
      status: existingSemIdx === targetSemIndex ? "in_target" : "planned_elsewhere",
      plannedSemIndex: existingSemIdx,
      plannedSemLabel: existingLabel,
      reason:
        existingSemIdx === targetSemIndex
          ? `Already in ${existingLabel}.`
          : `Already planned in ${existingLabel}.`,
      missingHpReasons: [],
      spWarnings: [],
    };
  }

  const missingHpReasons = [];
  for (const pid of course.hp || []) {
    if (isCourseDone(pid, configState)) continue;

    const pCourse = sequence.courseMap[pid];
    const pCode = getCourseDisplayCode(
      pCourse || { id: pid, code: pid },
      configState?.text,
    );
    const pSemIdx = plannedMap.get(pid);

    if (pSemIdx !== undefined && pSemIdx < targetSemIndex) {
      continue;
    }

    if (pSemIdx === targetSemIndex) {
      missingHpReasons.push(
        `${pCode} is planned in the same semester (must be completed or planned in an earlier semester)`,
      );
    } else if (pSemIdx !== undefined && pSemIdx > targetSemIndex) {
      const pLabel = plan.semesters[pSemIdx]?.label || `Planned Sem ${pSemIdx + 1}`;
      missingHpReasons.push(
        `${pCode} is planned in a later semester (${pLabel})`,
      );
    } else {
      missingHpReasons.push(
        `${pCode} is not completed or planned in an earlier semester`,
      );
    }
  }

  const spWarnings = [];
  for (const pid of course.sp || []) {
    if (isCourseDone(pid, configState)) continue;
    const pSemIdx = plannedMap.get(pid);
    if (pSemIdx !== undefined && pSemIdx < targetSemIndex) continue;

    const pCourse = sequence.courseMap[pid];
    const pCode = getCourseDisplayCode(
      pCourse || { id: pid, code: pid },
      configState?.text,
    );
    if (pSemIdx === targetSemIndex) {
      spWarnings.push(`Soft prereq ${pCode} is in the same semester (non-blocking).`);
    } else if (pSemIdx !== undefined && pSemIdx > targetSemIndex) {
      spWarnings.push(`Soft prereq ${pCode} is planned later (non-blocking).`);
    } else {
      spWarnings.push(`Soft prereq ${pCode} is not completed or planned earlier.`);
    }
  }

  if (missingHpReasons.length > 0) {
    return {
      eligible: false,
      status: "blocked",
      reason: `Blocked: ${missingHpReasons.join("; ")}.`,
      missingHpReasons,
      spWarnings,
    };
  }

  return {
    eligible: true,
    status: "eligible",
    reason:
      (course.hp || []).length > 0
        ? "All hard prerequisites completed or planned earlier."
        : "No hard prerequisites required.",
    missingHpReasons: [],
    spWarnings,
  };
}

/**
 * Adds a course to `targetSemIndex` if hard prerequisites are satisfied.
 */
export function addCourseToPlan(
  courseId,
  targetSemIndex,
  plan,
  sequence,
  configState,
) {
  const targetSem = plan?.semesters?.[targetSemIndex];
  if (!targetSem) {
    return { ok: false, reason: "Target semester not found.", spWarnings: [] };
  }

  const course = sequence.courseMap[courseId];
  const check = checkCoursePlanEligibility(
    course,
    targetSemIndex,
    plan,
    sequence,
    configState,
  );

  if (!check.eligible) {
    return {
      ok: false,
      reason: check.reason,
      missingHpReasons: check.missingHpReasons,
      spWarnings: check.spWarnings,
    };
  }

  targetSem.courseIds.push(courseId);
  return {
    ok: true,
    reason: "added",
    spWarnings: check.spWarnings,
  };
}

/**
 * Reconciles `plan` against completed courses and strict HP semester ordering.
 * - Drops any planned course that has since been completed/waived (`completedRemovedIds`).
 * - Cascade-removes any planned course whose HPs are no longer completed or
 *   planned in a strictly earlier semester (`cascadedIds`).
 */
export function reconcilePlanWithPrerequisites(plan, sequence, configState) {
  if (!plan || !Array.isArray(plan.semesters)) {
    return { cascadedIds: [], completedRemovedIds: [] };
  }

  const completedRemovedIds = [];
  const cascadedIds = [];

  // 1. Remove unknown or completed/waived courses
  plan.semesters.forEach((sem) => {
    sem.courseIds = (sem.courseIds || []).filter((cid) => {
      if (!sequence.courseMap[cid]) return false;
      if (isCourseDone(cid, configState)) {
        completedRemovedIds.push(cid);
        return false;
      }
      return true;
    });
  });

  // 2. Iteratively cascade-remove courses whose HPs are not met earlier
  let changed = true;
  while (changed) {
    changed = false;
    const plannedMap = buildPlannedIndexMap(plan);

    for (let semIdx = 0; semIdx < plan.semesters.length; semIdx += 1) {
      const sem = plan.semesters[semIdx];
      const nextIds = [];
      for (const cid of sem.courseIds) {
        const course = sequence.courseMap[cid];
        const hpMet = (course?.hp || []).every((pid) => {
          if (isCourseDone(pid, configState)) return true;
          const pSemIdx = plannedMap.get(pid);
          return pSemIdx !== undefined && pSemIdx < semIdx;
        });

        if (hpMet) {
          nextIds.push(cid);
        } else {
          cascadedIds.push(cid);
          changed = true;
        }
      }
      sem.courseIds = nextIds;
    }
  }

  return { cascadedIds, completedRemovedIds };
}

/**
 * Removes a planned course and cascades any downstream planned courses
 * whose hard prerequisites are no longer met.
 */
export function removeCourseFromPlan(courseId, plan, sequence, configState) {
  let removed = false;
  (plan?.semesters || []).forEach((sem) => {
    const before = sem.courseIds.length;
    sem.courseIds = sem.courseIds.filter((cid) => cid !== courseId);
    if (sem.courseIds.length < before) {
      removed = true;
    }
  });

  const { cascadedIds } = reconcilePlanWithPrerequisites(
    plan,
    sequence,
    configState,
  );
  return { ok: removed, removedId: courseId, cascadedIds };
}

/**
 * Moves a planned course to `targetSemIndex` if its HPs allow it,
 * then reconciles downstream planned courses (cascading if moved later).
 */
export function moveCourseInPlan(
  courseId,
  targetSemIndex,
  plan,
  sequence,
  configState,
) {
  const targetSem = plan?.semesters?.[targetSemIndex];
  if (!targetSem) {
    return { ok: false, reason: "Target semester not found.", cascadedIds: [] };
  }

  const course = sequence.courseMap[courseId];
  const check = checkCoursePlanEligibility(
    course,
    targetSemIndex,
    plan,
    sequence,
    configState,
    { ignoreCurrentPlacement: true },
  );

  if (!check.eligible) {
    return {
      ok: false,
      reason: check.reason,
      cascadedIds: [],
    };
  }

  (plan.semesters || []).forEach((sem) => {
    sem.courseIds = sem.courseIds.filter((cid) => cid !== courseId);
  });
  targetSem.courseIds.push(courseId);

  const { cascadedIds } = reconcilePlanWithPrerequisites(
    plan,
    sequence,
    configState,
  );

  return {
    ok: true,
    cascadedIds,
    spWarnings: check.spWarnings,
  };
}

/**
 * Removes a planned semester slot and cascades any downstream planned courses
 * whose hard prerequisites lived in that semester.
 */
export function removePlannedSemester(semIndex, plan, sequence, configState) {
  if (!plan || !Array.isArray(plan.semesters) || plan.semesters.length <= 1) {
    return { ok: false, reason: "At least one semester slot must remain.", cascadedIds: [] };
  }
  const removedSem = plan.semesters[semIndex];
  if (!removedSem) {
    return { ok: false, reason: "Semester not found.", cascadedIds: [] };
  }
  const removedCourses = [...removedSem.courseIds];
  plan.semesters.splice(semIndex, 1);

  const { cascadedIds } = reconcilePlanWithPrerequisites(
    plan,
    sequence,
    configState,
  );
  return {
    ok: true,
    removedLabel: removedSem.label,
    removedCourses,
    cascadedIds,
  };
}

/**
 * Adds a new semester slot at the end of the plan.
 */
export function addPlannedSemester(plan) {
  const existingIds = new Set((plan.semesters || []).map((s) => s.id));
  let idx = (plan.semesters?.length || 0) + 1;
  let id = `term-${idx}`;
  while (existingIds.has(id)) {
    idx += 1;
    id = `term-${idx}`;
  }
  const entry = {
    id,
    label: `Planned Sem ${plan.semesters.length + 1}`,
    courseIds: [],
  };
  plan.semesters.push(entry);
  return entry;
}

/**
 * Computes per-semester course count and strictly verified-only credit totals.
 * Never invents credits for courses with unknown/unverified credits.
 */
export function computeSemesterPlanStats(semEntry, sequence) {
  let courseCount = 0;
  let milestoneCount = 0;
  let verifiedCredits = 0;
  let verifiedCount = 0;
  let unverifiedCount = 0;

  for (const cid of semEntry?.courseIds || []) {
    const course = sequence.courseMap[cid];
    if (!course) continue;
    if (course.isOptionalDeferred) continue;

    if (course.isMilestone) {
      milestoneCount += 1;
      continue;
    }

    courseCount += 1;
    if (
      course.creditVerified === true &&
      typeof course.credits === "number" &&
      Number.isFinite(course.credits)
    ) {
      verifiedCredits += course.credits;
      verifiedCount += 1;
    } else {
      unverifiedCount += 1;
    }
  }

  const unverifiedLabel =
    unverifiedCount > 0
      ? `${unverifiedCount} ${unverifiedCount === 1 ? "course" : "courses"} with unverified credits`
      : null;

  let creditSummaryText = "0 credits";
  if (courseCount === 0) {
    creditSummaryText = "0 credits";
  } else if (unverifiedCount === 0) {
    creditSummaryText = `${verifiedCredits} verified ${verifiedCredits === 1 ? "credit" : "credits"}`;
  } else if (verifiedCredits > 0) {
    creditSummaryText = `${verifiedCredits} verified ${verifiedCredits === 1 ? "credit" : "credits"} · ${unverifiedLabel}`;
  } else {
    creditSummaryText = unverifiedLabel;
  }

  return {
    courseCount,
    milestoneCount,
    verifiedCredits,
    verifiedCount,
    unverifiedCount,
    unverifiedLabel,
    creditSummaryText,
  };
}

/**
 * Computes overall summary metrics across all planned semesters.
 */
export function computeOverallPlanStats(plan, sequence) {
  let totalCourses = 0;
  let totalMilestones = 0;
  let totalVerifiedCredits = 0;
  let totalUnverifiedCourses = 0;

  (plan?.semesters || []).forEach((sem) => {
    const stats = computeSemesterPlanStats(sem, sequence);
    totalCourses += stats.courseCount;
    totalMilestones += stats.milestoneCount;
    totalVerifiedCredits += stats.verifiedCredits;
    totalUnverifiedCourses += stats.unverifiedCount;
  });

  const unverifiedLabel =
    totalUnverifiedCourses > 0
      ? `${totalUnverifiedCourses} ${totalUnverifiedCourses === 1 ? "course" : "courses"} with unverified credits`
      : null;

  return {
    semesterCount: plan?.semesters?.length || 0,
    totalCourses,
    totalMilestones,
    totalVerifiedCredits,
    totalUnverifiedCourses,
    unverifiedLabel,
  };
}
