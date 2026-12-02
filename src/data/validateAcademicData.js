import { CATEGORIES, MAJORS, getAllConfigPairs } from "./constants.js";
import { EEE_COURSE_CATALOG } from "./courseCatalog.js";
import { CS_PROGRAM_META } from "./csSequences.js";
import { CSE_PROGRAM_META } from "./cseSequences.js";
import { EEE_PREREQUISITES, EEE_PROGRAM_META } from "./eeeSequences.js";
import { getCourseSequence } from "./sequenceService.js";

const EXPECTED_SEMESTERS = {
  [MAJORS.CS]: CS_PROGRAM_META.expectedSemesters,
  [MAJORS.CSE]: CSE_PROGRAM_META.expectedSemesters,
  [MAJORS.EEE]: EEE_PROGRAM_META.expectedSemesters,
};

/**
 * Structured registry of academic data conflicts between the CS/CSE reference HTMLs
 * and the legacy GitHub repository, along with approved resolution policies.
 */
export const KNOWN_ACADEMIC_CONFLICTS = Object.freeze([
  {
    id: "CSE_MISSING_CSE360_IN_MAT092",
    affected: "CSE + ENG091_MAT092 / ENG101_MAT092 / ENG102_MAT092",
    description:
      "CSE360 (HP: CSE341) appears in Sem 9 in all three CSE MAT110 configurations and is absent from all three CSE MAT092 configurations in the reference HTML, whereas the legacy repository included CSE360 in ENG091+MAT092.",
    resolutionPolicy:
      "Follow the CSE reference HTML strictly: keep CSE360 in all three MAT110 configurations and omit CSE360 from all three MAT092 configurations (including legacy view).",
    sourceOfTruth: "bracu_cse_course_sequence_explorer_c3e92a5d.html",
    status: "resolved_by_policy",
    requiresManualVerification: false,
  },
  {
    id: "CS_GENED_SLOT_COUNT_MISMATCH",
    affected: "CS + ENG091_MAT092 (6 generic GenEds) vs other 5 CS placements (5 generic GenEds)",
    description:
      "cs-eng091-mat092 defines 6 generic 'GenEd Course' slots (14 credit GenEds total), whereas the other 5 CS placements define 5 generic 'GenEd Course' slots (13 credit GenEds total).",
    resolutionPolicy:
      "Preserve the exact per-placement generic GenEd slot count from the CS reference HTML without normalizing across placements.",
    sourceOfTruth: "bracu_cs_course_sequence_explorer_2719b5d5.html",
    status: "resolved_by_policy",
    requiresManualVerification: false,
  },
  {
    id: "CSE_GENED_SLOT_COUNT_MISMATCH",
    affected: "CSE + ENG091_MAT110 (4 generic GenEds) vs other 5 CSE placements (5 generic GenEds)",
    description:
      "cse-eng091-mat110 defines 4 generic 'GenEd Course' slots (12 credit GenEds total), whereas the other 5 CSE placements define 5 generic 'GenEd Course' slots (13 credit GenEds total).",
    resolutionPolicy:
      "Preserve the exact per-placement generic GenEd slot count from the CSE reference HTML without normalizing across placements.",
    sourceOfTruth: "bracu_cse_course_sequence_explorer_c3e92a5d.html",
    status: "resolved_by_policy",
    requiresManualVerification: false,
  },
  {
    id: "REFERENCE_NO_CREDIT_METADATA",
    affected: "All 12 CS & CSE configurations vs legacy index.html",
    description:
      "Neither reference HTML includes numeric course credits; both label Pre-Thesis I and Pre-Thesis II as '(Not a course)'. Legacy index.html assigned 3 credits to standard courses and Pre-Thesis I/II.",
    resolutionPolicy:
      "Set canonical credits to null where unspecified in reference HTMLs (0 only for explicit non-credit MAT092/ENG091 and deferred CSE400_EXP; 4 credits for Final Thesis CSE400 confirmed by the project owner). Never assign numeric credits to Pre-Thesis I or II. Any legacy 3-credit compatibility fallback carries creditVerified: false and creditSource: 'legacy_repo_unverified'.",
    sourceOfTruth:
      "bracu_cs_course_sequence_explorer_2719b5d5.html & bracu_cse_course_sequence_explorer_c3e92a5d.html",
    status: "requires_manual_verification",
    requiresManualVerification: true,
  },
  {
    id: "CSE_PREREQ_DELTAS_VS_LEGACY",
    affected: "CSE (CSE341, CSE420, CSE461, CSE490, and semester placements)",
    description:
      "Legacy index.html differed from the CSE reference HTML: CSE341 used SP instead of HP(CSE321+CSE340); CSE420 used HP(CSE321+CSE331+CSE340) instead of HP(CSE221+CSE331+CSE341); CSE461 used HP(CSE260) instead of HP(CSE341); CSE490 was missing.",
    resolutionPolicy:
      "Replace all conflicting legacy prerequisites, missing courses, and semester placements with the CSE reference HTML definitions.",
    sourceOfTruth: "bracu_cse_course_sequence_explorer_c3e92a5d.html",
    status: "resolved_by_policy",
    requiresManualVerification: false,
  },
]);

/**
 * Validates a single sequence returned by getCourseSequence().
 */
export function validateSingleSequence(seq) {
  const errors = [];
  const warnings = [];

  const expectedSems = EXPECTED_SEMESTERS[seq.major];
  const actualSems = seq.semesters.map((s) => s.sem);

  // 1. Expected semesters check
  if (JSON.stringify(actualSems) !== JSON.stringify(expectedSems)) {
    errors.push(
      `Semester list mismatch: expected [${expectedSems.join(", ")}], got [${actualSems.join(", ")}]`,
    );
  }

  // 2. Duplicate course IDs & ordering tracking
  const seenIds = new Map();
  const semIndexByCourse = new Map();

  seq.semesters.forEach((semEntry, semIdx) => {
    if (!Array.isArray(semEntry.courses) || semEntry.courses.length === 0) {
      errors.push(`Semester "${semEntry.sem}" has no courses.`);
    }
    semEntry.courses.forEach((course) => {
      if (seenIds.has(course.id)) {
        errors.push(
          `Duplicate course ID "${course.id}" in Sem "${semEntry.sem}" (first seen in Sem "${seenIds.get(course.id)}").`,
        );
      } else {
        seenIds.set(course.id, semEntry.sem);
        semIndexByCourse.set(course.id, semIdx);
      }

      if (!Object.prototype.hasOwnProperty.call(CATEGORIES, course.cat)) {
        errors.push(`Unknown category "${course.cat}" on course "${course.id}".`);
      }

      if (!Array.isArray(course.hp) || !Array.isArray(course.sp)) {
        errors.push(`Course "${course.id}" must define both hp[] and sp[] arrays.`);
      }
    });
  });

  // 3. Prerequisite referential integrity, HP/SP separation, and semester-order check
  const externalPrereqs = [];
  seq.semesters.forEach((semEntry, semIdx) => {
    semEntry.courses.forEach((course) => {
      const hpSet = new Set();
      const spSet = new Set();

      course.hp.forEach((pid) => {
        if (hpSet.has(pid)) {
          errors.push(`Duplicate HP "${pid}" on "${course.id}".`);
        }
        hpSet.add(pid);

        if (!seenIds.has(pid)) {
          externalPrereqs.push({ courseId: course.id, prereqId: pid, kind: "HP" });
          errors.push(`Course "${course.id}" references missing/external HP "${pid}".`);
        } else if (semIndexByCourse.get(pid) >= semIdx) {
          errors.push(
            `Prerequisite order violation: "${course.id}" (Sem ${semEntry.sem}) has HP "${pid}" in Sem ${seenIds.get(pid)}.`,
          );
        }
      });

      course.sp.forEach((pid) => {
        if (spSet.has(pid)) {
          errors.push(`Duplicate SP "${pid}" on "${course.id}".`);
        }
        spSet.add(pid);

        if (hpSet.has(pid)) {
          errors.push(`Prerequisite "${pid}" appears in BOTH hp and sp for "${course.id}".`);
        }

        if (!seenIds.has(pid)) {
          externalPrereqs.push({ courseId: course.id, prereqId: pid, kind: "SP" });
          errors.push(`Course "${course.id}" references missing/external SP "${pid}".`);
        } else if (semIndexByCourse.get(pid) >= semIdx) {
          errors.push(
            `Prerequisite order violation: "${course.id}" (Sem ${semEntry.sem}) has SP "${pid}" in Sem ${seenIds.get(pid)}.`,
          );
        }
      });
    });
  });

  // 4. Cycle detection (DFS across HP + SP)
  const visiting = new Set();
  const visited = new Set();
  function hasCycle(id) {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    const node = seq.courseMap[id];
    const deps = [...(node?.hp || []), ...(node?.sp || [])];
    for (const dep of deps) {
      if (seq.courseMap[dep] && hasCycle(dep)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  }

  for (const id of Object.keys(seq.courseMap)) {
    if (hasCycle(id)) {
      errors.push(`Cycle detected in prerequisite graph involving "${id}".`);
      break;
    }
  }

  // 5. Elective count check driven by program metadata
  const electiveCount = seq.stats.byCategory.elective || 0;
  const expectedElectives = seq.electiveCount;
  if (electiveCount !== expectedElectives) {
    errors.push(
      `Expected ${expectedElectives} elective slots for ${seq.major}, found ${electiveCount}.`,
    );
  }

  // 6. Program-specific structural & prerequisite invariants
  if (seq.major === MAJORS.CS || seq.major === MAJORS.CSE) {
    const cse260 = seq.courseMap?.CSE260;
    if (!cse260) {
      errors.push(`Expected CSE260 to exist in ${seq.key}.`);
    } else if (cse260.hp.length > 0 || cse260.sp.length > 0) {
      errors.push(
        `CSE260 must have empty hp[] and sp[] in ${seq.key}, found hp=${JSON.stringify(cse260.hp)} sp=${JSON.stringify(cse260.sp)}.`,
      );
    }
  } else if (seq.major === MAJORS.EEE) {
    if (seq.semesters.length !== EEE_PROGRAM_META.totalSemesters) {
      errors.push(
        `Expected ${EEE_PROGRAM_META.totalSemesters} semesters for ${seq.key}, found ${seq.semesters.length}.`,
      );
    }

    for (const courseId of Object.keys(seq.courseMap)) {
      if (!Object.prototype.hasOwnProperty.call(EEE_COURSE_CATALOG, courseId)) {
        errors.push(`Course "${courseId}" in ${seq.key} does not exist in EEE_COURSE_CATALOG.`);
      }
    }
    for (const catalogId of Object.keys(EEE_COURSE_CATALOG)) {
      if (!Object.prototype.hasOwnProperty.call(seq.courseMap, catalogId)) {
        errors.push(`Catalog course "${catalogId}" is missing from ${seq.key} sequence.`);
      }
    }

    for (const [kind, edgeMap] of [
      ["HP", EEE_PREREQUISITES.hp],
      ["SP", EEE_PREREQUISITES.sp],
    ]) {
      for (const [targetId, prereqIds] of Object.entries(edgeMap)) {
        if (!EEE_COURSE_CATALOG[targetId] || !seq.courseMap[targetId]) {
          errors.push(`EEE ${kind} edge target "${targetId}" does not exist in catalog/sequence.`);
        }
        for (const prereqId of prereqIds) {
          if (!EEE_COURSE_CATALOG[prereqId] || !seq.courseMap[prereqId]) {
            errors.push(`EEE ${kind} edge source "${prereqId}" -> "${targetId}" does not exist in catalog/sequence.`);
          }
        }
      }
    }

    const editableGenEdCount = Object.values(seq.courseMap).filter(
      (c) => c.cat === "gened" && c.editable,
    ).length;
    if (editableGenEdCount !== EEE_PROGRAM_META.gedSlotCount) {
      errors.push(
        `Expected ${EEE_PROGRAM_META.gedSlotCount} editable GED slots for ${seq.key}, found ${editableGenEdCount}.`,
      );
    }

    const thesisCount = seq.stats.byCategory.thesis || 0;
    if (thesisCount !== EEE_PROGRAM_META.thesisCount) {
      errors.push(
        `Expected ${EEE_PROGRAM_META.thesisCount} thesis nodes for ${seq.key}, found ${thesisCount}.`,
      );
    }

    if (
      Object.keys(EEE_PREREQUISITES.hp).length > 0 ||
      Object.keys(EEE_PREREQUISITES.sp).length > 0
    ) {
      errors.push(`Expected 0 prerequisite edges for ${seq.key} (${EEE_PROGRAM_META.curriculum}).`);
    }

    for (const course of Object.values(seq.courseMap)) {
      if (course.credits !== null || course.creditVerified !== false) {
        errors.push(
          `Expected unverified null credits on EEE V3 course "${course.id}", found credits=${course.credits}, creditVerified=${course.creditVerified}.`,
        );
      }
      if (course.title !== null || course.titleVerified !== false) {
        errors.push(
          `Expected null/unverified title on EEE V3 course "${course.id}".`,
        );
      }
    }
  }

  return {
    key: seq.key,
    major: seq.major,
    placementCombination: seq.placementCombination,
    semestersCount: seq.semesters.length,
    totalNodes: seq.stats.totalNodes,
    byCategory: seq.stats.byCategory,
    externalPrereqs,
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validates all 13 (major × placementCombination) configurations.
 */
export function validateAllAcademicData() {
  const pairs = getAllConfigPairs();
  const results = [];

  for (const { major, placementCombination } of pairs) {
    const seq = getCourseSequence(major, placementCombination);
    results.push(validateSingleSequence(seq));
  }

  const allValid = results.length === pairs.length && results.every((r) => r.valid);

  return {
    totalConfigurations: results.length,
    allValid,
    results,
    knownConflicts: KNOWN_ACADEMIC_CONFLICTS,
  };
}
