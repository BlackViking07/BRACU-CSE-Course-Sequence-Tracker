import { CATEGORIES } from "../data/constants.js";

/**
 * Pure UI helper utilities over sequence objects returned by getCourseSequence().
 * Never mutates academic definitions.
 */

export const CATEGORY_STYLES = Object.freeze({
  program: {
    label: "Program Core",
    accentText: "text-[#2563EB] dark:text-[#60A5FA]",
    nodeBg: "bg-white dark:bg-[#111C2E]",
    nodeBorder: "border-[#E2E8F0] dark:border-[#334155]",
    topStripe: "border-t-2 border-t-[#2563EB] dark:border-t-[#60A5FA]",
    swatchBg: "bg-[#2563EB] dark:bg-[#60A5FA]",
  },
  school: {
    label: "School Core",
    accentText: "text-[#4F46E5] dark:text-[#818CF8]",
    nodeBg: "bg-white dark:bg-[#111C2E]",
    nodeBorder: "border-[#E2E8F0] dark:border-[#334155]",
    topStripe: "border-t-2 border-t-[#4F46E5] dark:border-t-[#818CF8]",
    swatchBg: "bg-[#4F46E5] dark:bg-[#818CF8]",
  },
  gened: {
    label: "GenEd",
    accentText: "text-[#B45309] dark:text-[#FBBF24]",
    nodeBg: "bg-white dark:bg-[#111C2E]",
    nodeBorder: "border-[#E2E8F0] dark:border-[#334155]",
    topStripe: "border-t-2 border-t-[#D97706] dark:border-t-[#F59E0B]",
    swatchBg: "bg-[#D97706] dark:bg-[#FBBF24]",
  },
  "gened-nc": {
    label: "GenEd (Non-credit)",
    accentText: "text-[#64748B] dark:text-[#94A3B8]",
    nodeBg: "bg-[#F8FAFC] dark:bg-[#0E1728]",
    nodeBorder: "border-dashed border-[#CBD5E1] dark:border-[#475569]",
    topStripe: "border-t-2 border-t-[#64748B] dark:border-t-[#94A3B8]",
    swatchBg: "bg-[#64748B] dark:bg-[#94A3B8]",
  },
  elective: {
    label: "Program Elective",
    accentText: "text-[#0F766E] dark:text-[#2DD4BF]",
    nodeBg: "bg-white dark:bg-[#111C2E]",
    nodeBorder: "border-[#E2E8F0] dark:border-[#334155]",
    topStripe: "border-t-2 border-t-[#0D9488] dark:border-t-[#2DD4BF]",
    swatchBg: "bg-[#0D9488] dark:bg-[#2DD4BF]",
  },
  thesis: {
    label: "Thesis / Project",
    accentText: "text-[#6D28D9] dark:text-[#C084FC]",
    nodeBg: "bg-white dark:bg-[#111C2E]",
    nodeBorder: "border-[#E2E8F0] dark:border-[#334155]",
    topStripe: "border-t-2 border-t-[#7C3AED] dark:border-t-[#A78BFA]",
    swatchBg: "bg-[#7C3AED] dark:bg-[#A78BFA]",
  },
});

export function getCategoryMeta(catId) {
  const base = CATEGORIES[catId] || { id: catId, label: catId };
  const style = CATEGORY_STYLES[catId] || CATEGORY_STYLES.program;
  return { ...base, ...style };
}

export function getCourseDisplayCode(course, textMap = {}) {
  if (course.editable) {
    const custom = (textMap[course.id] || "").trim();
    if (custom) return custom;
  }
  return course.code;
}

export function getEditableSlotTitle(course) {
  if (!course.editable) return null;
  if (course.cat === "elective") {
    return course.code.replace(": CSE ...", "");
  }
  return course.code;
}

export function getEditablePlaceholder(course, major, compact = false) {
  if (!course?.editable) return "";
  if (course.cat === "elective") {
    if (major === "EEE") {
      return compact ? "EEE ___" : "e.g. EEE 411";
    }
    return compact ? "CSE ___" : "e.g. CSE425";
  }
  return compact ? "GenEd code" : "e.g. SOC101";
}

export function formatCreditsLabel(course) {
  if (course.isMilestone) {
    return "Milestone (Not a course)";
  }
  if (
    course.creditSource === "reference_deferred_excluded" ||
    course.id === "CSE400_EXP"
  ) {
    return "0 credits (If deferred)";
  }
  if (course.isOptionalDeferred) {
    return "0 credits (If deferred)";
  }
  if (course.credits === 0) {
    return "0 credits (Non-credit)";
  }
  if (typeof course.credits === "number") {
    return `${course.credits} credits`;
  }
  return "Credits unspecified";
}

export function isCourseDone(courseId, configState) {
  return Boolean(configState?.done?.[courseId] || configState?.waived?.[courseId]);
}

/**
 * Computes readiness, completion, and focus/dependency relationship flags for a course node.
 */
export function getCourseStateFlags(
  course,
  sequence,
  configState,
  focusCourseId,
) {
  const isWaived = Boolean(configState?.waived?.[course.id]);
  const isCompleted = Boolean(configState?.done?.[course.id]) || isWaived;

  const missingHpIds = (course.hp || []).filter(
    (pid) => !isCourseDone(pid, configState),
  );
  const missingSpIds = (course.sp || []).filter(
    (pid) => !isCourseDone(pid, configState),
  );

  const isLocked = !isCompleted && missingHpIds.length > 0;
  const isReady = !isCompleted && missingHpIds.length === 0;
  const hasSoftWarning = !isCompleted && missingSpIds.length > 0;

  const isSelected = focusCourseId === course.id;
  const focusCourse = focusCourseId
    ? sequence.courseMap[focusCourseId]
    : null;

  const isHpOfSelected = Boolean(
    focusCourse &&
      !isSelected &&
      (focusCourse.hp || []).includes(course.id),
  );
  const isSpOfSelected = Boolean(
    focusCourse &&
      !isSelected &&
      (focusCourse.sp || []).includes(course.id),
  );
  const isUnlockedHpBySelected = Boolean(
    focusCourse &&
      !isSelected &&
      (focusCourse.unlocksHp || []).includes(course.id),
  );
  const isUnlockedSpBySelected = Boolean(
    focusCourse &&
      !isSelected &&
      (focusCourse.unlocksSp || []).includes(course.id),
  );

  const isRelatedToFocus =
    isSelected ||
    isHpOfSelected ||
    isSpOfSelected ||
    isUnlockedHpBySelected ||
    isUnlockedSpBySelected;

  let primaryState = "locked";
  if (isSelected) {
    primaryState = "selected";
  } else if (isHpOfSelected) {
    primaryState = "hp-prereq";
  } else if (isSpOfSelected) {
    primaryState = "sp-prereq";
  } else if (isUnlockedHpBySelected || isUnlockedSpBySelected) {
    primaryState = "unlocked-downstream";
  } else if (isCompleted) {
    primaryState = "completed";
  } else if (isReady) {
    primaryState = "available";
  }

  return {
    isWaived,
    isCompleted,
    isLocked,
    isReady,
    hasSoftWarning,
    missingHpIds,
    missingSpIds,
    isSelected,
    isHpOfSelected,
    isSpOfSelected,
    isUnlockedHpBySelected,
    isUnlockedSpBySelected,
    isRelatedToFocus,
    primaryState,
  };
}

/**
 * Generates an accurate academic explanation of why a course is completed,
 * available to take, or locked by prerequisites.
 */
export function explainCourseEligibility(course, sequence, configState) {
  const isWaived = Boolean(configState?.waived?.[course.id]);
  const isCompleted = Boolean(configState?.done?.[course.id]) || isWaived;
  const hpIds = course.hp || [];
  const spIds = course.sp || [];

  const missingHp = hpIds.filter((id) => !isCourseDone(id, configState));
  const missingSp = spIds.filter((id) => !isCourseDone(id, configState));

  const formatNames = (ids) =>
    ids
      .map((id) =>
        getCourseDisplayCode(
          sequence.courseMap[id] || { id, code: id },
          configState?.text,
        ),
      )
      .join(", ");

  let availabilityText = "";
  let statusTone = "available";

  if (isWaived) {
    availabilityText = "Waived foundation requirement.";
    statusTone = "completed";
  } else if (isCompleted) {
    availabilityText = "Completed and satisfies downstream prerequisites.";
    statusTone = "completed";
  } else if (missingHp.length > 0) {
    availabilityText = `Locked — complete hard prerequisite${missingHp.length > 1 ? "s" : ""} ${formatNames(missingHp)} first.`;
    statusTone = "locked";
  } else if (hpIds.length > 0) {
    availabilityText = `Available to take — all hard prerequisites (${formatNames(hpIds)}) are completed.`;
    statusTone = "available";
  } else {
    availabilityText =
      "Available to take — no hard prerequisites are required.";
    statusTone = "available";
  }

  const spWarningText =
    !isCompleted && missingSp.length > 0
      ? `Informational advisory: soft prerequisite ${formatNames(missingSp)} is incomplete (does not block enrollment).`
      : null;

  return {
    statusTone,
    availabilityText,
    spWarningText,
    missingHp,
    missingSp,
  };
}

/**
 * Toggles completion with Hard Prerequisite enforcement and cascading uncheck.
 */
export function toggleCourseCompletion(
  courseId,
  wantDone,
  sequence,
  configState,
) {
  const course = sequence.courseMap[courseId];
  if (!course) {
    return {
      ok: false,
      reason: "Course not found.",
      missingIds: [],
      cascadedIds: [],
    };
  }

  if (wantDone) {
    const missingIds = (course.hp || []).filter(
      (pid) => !isCourseDone(pid, configState),
    );
    if (missingIds.length > 0) {
      return {
        ok: false,
        reason: "hard_prereq_unmet",
        missingIds,
        cascadedIds: [],
      };
    }
    configState.done[courseId] = true;
    return { ok: true, reason: "completed", missingIds: [], cascadedIds: [] };
  }

  delete configState.done[courseId];
  const cascadedIds = [];

  function cascade(targetId) {
    Object.values(sequence.courseMap).forEach((candidate) => {
      if (
        (candidate.hp || []).includes(targetId) &&
        configState.done[candidate.id] === true
      ) {
        delete configState.done[candidate.id];
        cascadedIds.push(candidate.id);
        cascade(candidate.id);
      }
    });
  }

  cascade(courseId);
  return { ok: true, reason: "unchecked", missingIds: [], cascadedIds };
}

/**
 * Computes compact progress summary + recommended eligible courses strictly from sequence HP rules.
 */
export function computeSequenceMetrics(sequence, configState) {
  const allCourses = sequence.semesters.flatMap((s) => s.courses);
  const totalNodes = allCourses.length;
  const completedNodes = allCourses.filter((c) =>
    isCourseDone(c.id, configState),
  ).length;
  const coreTrackable = allCourses.filter(
    (c) => !c.isOptionalDeferred && !c.isMilestone,
  );
  const completedCore = coreTrackable.filter((c) =>
    isCourseDone(c.id, configState),
  );
  const remainingCore = coreTrackable.filter(
    (c) => !isCourseDone(c.id, configState),
  );

  // Recommended Next Courses: uncompleted, non-deferred, non-milestone courses with all HPs met.
  const recommendedNext = allCourses.filter((c) => {
    if (c.isOptionalDeferred || c.isMilestone) return false;
    if (isCourseDone(c.id, configState)) return false;
    return (c.hp || []).every((pid) => isCourseDone(pid, configState));
  });

  const readyNodes = allCourses.filter((c) => {
    if (isCourseDone(c.id, configState)) return false;
    return (c.hp || []).every((pid) => isCourseDone(pid, configState));
  });

  const lockedCount = allCourses.filter((c) => {
    if (c.isOptionalDeferred || isCourseDone(c.id, configState)) return false;
    return (c.hp || []).some((pid) => !isCourseDone(pid, configState));
  }).length;

  const pct =
    coreTrackable.length > 0
      ? Math.round((completedCore.length / coreTrackable.length) * 100)
      : 0;

  const semesters = sequence.semesters.map((semEntry) => {
    const trackable = semEntry.courses.filter(
      (c) => !c.isOptionalDeferred && !c.isMilestone,
    );
    const doneCount = trackable.filter((c) =>
      isCourseDone(c.id, configState),
    ).length;
    const readyCount = trackable.filter(
      (c) =>
        !isCourseDone(c.id, configState) &&
        (c.hp || []).every((pid) => isCourseDone(pid, configState)),
    ).length;
    const semPct =
      trackable.length > 0
        ? Math.round((doneCount / trackable.length) * 100)
        : 0;

    return {
      sem: semEntry.sem,
      isRS: semEntry.isRS,
      total: trackable.length,
      done: doneCount,
      remaining: trackable.length - doneCount,
      readyCount,
      pct: semPct,
      courses: semEntry.courses,
    };
  });

  const categories = Object.keys(CATEGORIES)
    .map((catKey) => {
      const matching = allCourses.filter(
        (c) => c.cat === catKey && !c.isOptionalDeferred,
      );
      const done = matching.filter((c) => isCourseDone(c.id, configState)).length;
      const meta = getCategoryMeta(catKey);
      return {
        id: catKey,
        label: meta.label,
        swatchBg: meta.swatchBg,
        total: matching.length,
        done,
        pct:
          matching.length > 0 ? Math.round((done / matching.length) * 100) : 0,
      };
    })
    .filter((row) => row.total > 0);

  return {
    totalTrackable: coreTrackable.length,
    completedCount: completedCore.length,
    remainingCount: remainingCore.length,
    totalNodes,
    completedNodes,
    recommendedNext,
    readyNow: readyNodes,
    lockedCount,
    pct,
    semesters,
    categories,
  };
}

export function matchesSearchQuery(course, query, configState) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return true;
  const custom = (configState?.text?.[course.id] || "").toLowerCase();
  const titleText = (course.title || "").toLowerCase();
  const slotTitleText = (getEditableSlotTitle(course) || "").toLowerCase();
  const catLabel = getCategoryMeta(course.cat).label.toLowerCase();
  const hpText = (course.hp || []).join(" ").toLowerCase();
  const spText = (course.sp || []).join(" ").toLowerCase();

  return (
    course.id.toLowerCase().includes(q) ||
    course.code.toLowerCase().includes(q) ||
    titleText.includes(q) ||
    slotTitleText.includes(q) ||
    custom.includes(q) ||
    catLabel.includes(q) ||
    hpText.includes(q) ||
    spText.includes(q)
  );
}

/**
 * Computes sequence-scoped total courses and total credits using retained provenance.
 * Excludes non-course milestones (Pre-Thesis I/II) and optional deferred slots,
 * deduplicates by course.id, and never invents missing credit metadata.
 */
export function computeSequenceCreditSummary(sequence) {
  if (!sequence || !Array.isArray(sequence.semesters)) {
    return {
      totalCourses: 0,
      totalCredits: null,
      status: "unavailable",
      displayLabel: "Credit data unavailable",
      compactLabel: "Credit data unavailable",
      subNote: "No sequence selected",
      verifiedCount: 0,
      unverifiedCount: 0,
      missingCount: 0,
    };
  }

  const seenIds = new Set();
  let totalCourses = 0;
  let totalCredits = 0;
  let positiveNumericCount = 0;
  let verifiedCount = 0;
  let unverifiedNumericCount = 0;
  let missingCount = 0;

  for (const semEntry of sequence.semesters) {
    for (const course of semEntry.courses || []) {
      if (!course || seenIds.has(course.id)) continue;
      seenIds.add(course.id);

      if (course.isOptionalDeferred || course.isMilestone) continue;

      totalCourses += 1;

      if (typeof course.credits === "number" && Number.isFinite(course.credits)) {
        totalCredits += course.credits;
        if (course.credits > 0) {
          positiveNumericCount += 1;
          if (course.creditVerified === true) {
            verifiedCount += 1;
          } else {
            unverifiedNumericCount += 1;
          }
        } else if (course.creditVerified === true) {
          verifiedCount += 1;
        }
      } else {
        missingCount += 1;
      }
    }
  }

  if (positiveNumericCount === 0) {
    return {
      totalCourses,
      totalCredits: null,
      status: "unavailable",
      displayLabel: "Credit data unavailable",
      compactLabel: "Credit data unavailable",
      subNote: "Official numeric credits are not specified in reference curriculum data",
      verifiedCount,
      unverifiedCount: unverifiedNumericCount,
      missingCount,
    };
  }

  if (missingCount > 0 || unverifiedNumericCount > 0) {
    const qualifier = missingCount > 0 ? "Incomplete / Est." : "Unverified";
    return {
      totalCourses,
      totalCredits,
      status: "unverified",
      displayLabel: `${totalCredits} Credits (${qualifier})`,
      compactLabel: `${totalCredits} Credits (${qualifier})`,
      subNote:
        missingCount > 0
          ? `${missingCount} course(s) missing verified numeric credits`
          : "Based on unverified legacy credit metadata",
      verifiedCount,
      unverifiedCount: unverifiedNumericCount,
      missingCount,
    };
  }

  return {
    totalCourses,
    totalCredits,
    status: "verified",
    displayLabel: `${totalCredits} Credits`,
    compactLabel: `${totalCredits} Credits`,
    subNote: "Verified curriculum credits",
    verifiedCount,
    unverifiedCount: 0,
    missingCount: 0,
  };
}

/**
 * Computes completed credits for the active sequence strictly from verified numeric
 * credit metadata across completed/waived trackable courses.
 */
export function computeCompletedCreditSummary(sequence, configState) {
  if (!sequence || !Array.isArray(sequence.semesters)) {
    return {
      completedCourseCount: 0,
      verifiedCredits: 0,
      verifiedCourseCount: 0,
      unverifiedCourseCount: 0,
      status: "verified",
      compactLabel: "0 Credits Completed",
      tooltip: "0 completed courses",
    };
  }

  const seenIds = new Set();
  let completedCourseCount = 0;
  let verifiedCredits = 0;
  let verifiedCourseCount = 0;
  let unverifiedCourseCount = 0;

  for (const semEntry of sequence.semesters) {
    for (const course of semEntry.courses || []) {
      if (!course || seenIds.has(course.id)) continue;
      seenIds.add(course.id);

      if (course.isOptionalDeferred || course.isMilestone) continue;
      if (!isCourseDone(course.id, configState)) continue;

      completedCourseCount += 1;

      if (
        course.creditVerified === true &&
        typeof course.credits === "number" &&
        Number.isFinite(course.credits)
      ) {
        verifiedCredits += course.credits;
        verifiedCourseCount += 1;
      } else {
        unverifiedCourseCount += 1;
      }
    }
  }

  if (completedCourseCount === 0) {
    return {
      completedCourseCount: 0,
      verifiedCredits: 0,
      verifiedCourseCount: 0,
      unverifiedCourseCount: 0,
      status: "verified",
      compactLabel: "0 Credits Completed",
      tooltip: "0 completed courses (0 credits completed)",
    };
  }

  if (unverifiedCourseCount === 0) {
    const unit = verifiedCredits === 1 ? "Credit" : "Credits";
    return {
      completedCourseCount,
      verifiedCredits,
      verifiedCourseCount,
      unverifiedCourseCount: 0,
      status: "verified",
      compactLabel: `${verifiedCredits} ${unit} Completed`,
      tooltip: `Verified credit sum across ${completedCourseCount} completed course(s)`,
    };
  }

  return {
    completedCourseCount,
    verifiedCredits,
    verifiedCourseCount,
    unverifiedCourseCount,
    status: "partial",
    compactLabel: `${verifiedCredits} Verified Credits Completed (${unverifiedCourseCount} unverified)`,
    tooltip: `Sums strictly verified numeric credits (${verifiedCredits} cr) across completed courses; ${unverifiedCourseCount} completed course(s) have unverified credits in reference data`,
  };
}

