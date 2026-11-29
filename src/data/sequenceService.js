import {
  CATEGORIES,
  MAJORS,
  MAJOR_LIST,
  PLACEMENT_LIST,
  normalizeMajor,
  normalizePlacementCombination,
} from "./constants.js";
import { CS_COURSE_CATALOG, CSE_COURSE_CATALOG } from "./courseCatalog.js";
import {
  CS_PLACEMENT_HP_OVERRIDES,
  CS_PLACEMENT_SEQUENCES,
  CS_PREREQUISITES,
  CS_PROGRAM_META,
} from "./csSequences.js";
import {
  CSE_PLACEMENT_HP_OVERRIDES,
  CSE_PLACEMENT_SEQUENCES,
  CSE_PREREQUISITES,
  CSE_PROGRAM_META,
} from "./cseSequences.js";

const PROGRAM_REGISTRY = Object.freeze({
  [MAJORS.CS]: {
    meta: CS_PROGRAM_META,
    catalog: CS_COURSE_CATALOG,
    prerequisites: CS_PREREQUISITES,
    placementOverrides: CS_PLACEMENT_HP_OVERRIDES,
    sequences: CS_PLACEMENT_SEQUENCES,
  },
  [MAJORS.CSE]: {
    meta: CSE_PROGRAM_META,
    catalog: CSE_COURSE_CATALOG,
    prerequisites: CSE_PREREQUISITES,
    placementOverrides: CSE_PLACEMENT_HP_OVERRIDES,
    sequences: CSE_PLACEMENT_SEQUENCES,
  },
});

/**
 * Generates a hydrated, self-contained course sequence for a given
 * major ("CS" | "CSE") and placementCombination ("ENG091_MAT092", etc.).
 */
export function getCourseSequence(major, placementCombination) {
  const canonicalMajor = normalizeMajor(major);
  if (!canonicalMajor) {
    throw new Error(
      `Unsupported major "${major}". Expected one of: ${MAJOR_LIST.join(", ")}.`,
    );
  }

  const canonicalPlacement = normalizePlacementCombination(placementCombination);
  if (!canonicalPlacement) {
    throw new Error(
      `Unsupported placement combination "${placementCombination}". Expected one of: ${PLACEMENT_LIST.join(", ")}.`,
    );
  }

  const program = PROGRAM_REGISTRY[canonicalMajor];
  const rawSeq = program.sequences[canonicalPlacement];
  if (!rawSeq) {
    throw new Error(
      `Sequence not found for ${canonicalMajor} + ${canonicalPlacement}.`,
    );
  }

  const hpOverrides = program.placementOverrides[canonicalPlacement] || {};
  const courseMap = {};
  const unlocksHp = {};
  const unlocksSp = {};
  const byCategory = Object.fromEntries(Object.keys(CATEGORIES).map((k) => [k, 0]));

  const semesters = rawSeq.semesters.map((semEntry) => {
    const courses = semEntry.courseIds.map((courseId) => {
      const meta = program.catalog[courseId];
      if (!meta) {
        throw new Error(
          `Missing catalog entry for "${courseId}" in ${canonicalMajor} + ${canonicalPlacement}.`,
        );
      }

      const hp = Array.isArray(hpOverrides[courseId])
        ? [...hpOverrides[courseId]]
        : [...(program.prerequisites.hp[courseId] || [])];
      const sp = [...(program.prerequisites.sp[courseId] || [])];

      const courseObj = {
        id: meta.id,
        code: meta.code,
        cat: meta.cat,
        credits: meta.credits ?? null,
        creditVerified: meta.creditVerified ?? false,
        creditSource: meta.creditSource ?? "reference_unspecified",
        editable: !!meta.editable,
        excludeFromTotal: !!meta.excludeFromTotal,
        isMilestone: !!meta.isMilestone,
        isOptionalDeferred: !!meta.isOptionalDeferred,
        semester: semEntry.sem,
        hp,
        sp,
      };

      if (hp.length > 0 && program.prerequisites.hpLabels[courseId]) {
        courseObj.hpLabel = program.prerequisites.hpLabels[courseId];
      }
      if (sp.length > 0 && program.prerequisites.spLabels[courseId]) {
        courseObj.spLabel = program.prerequisites.spLabels[courseId];
      }
      if (meta.hidePrereqText) {
        courseObj.hidePrereqText = true;
      }

      courseMap[courseId] = courseObj;
      unlocksHp[courseId] = [];
      unlocksSp[courseId] = [];
      if (Object.prototype.hasOwnProperty.call(byCategory, meta.cat)) {
        byCategory[meta.cat] += 1;
      }

      return courseObj;
    });

    return {
      sem: semEntry.sem,
      isRS: !!semEntry.isRS,
      courses,
    };
  });

  // Compute reverse dependency edges while keeping HP and SP strictly separated.
  semesters.forEach((semEntry) => {
    semEntry.courses.forEach((course) => {
      course.hp.forEach((prereqId) => {
        if (unlocksHp[prereqId]) {
          unlocksHp[prereqId].push(course.id);
        }
      });
      course.sp.forEach((prereqId) => {
        if (unlocksSp[prereqId]) {
          unlocksSp[prereqId].push(course.id);
        }
      });
    });
  });

  Object.keys(courseMap).forEach((courseId) => {
    courseMap[courseId].unlocksHp = unlocksHp[courseId];
    courseMap[courseId].unlocksSp = unlocksSp[courseId];
  });

  return {
    key: `${canonicalMajor}+${canonicalPlacement}`,
    id: rawSeq.id,
    major: canonicalMajor,
    programTitle: program.meta.title,
    placementCombination: canonicalPlacement,
    label: rawSeq.label,
    totalSemesters: program.meta.totalSemesters,
    electiveCount: program.meta.electiveCount,
    semesters,
    courseMap,
    prerequisites: {
      hp: Object.fromEntries(
        Object.entries(courseMap).map(([id, c]) => [id, [...c.hp]]),
      ),
      sp: Object.fromEntries(
        Object.entries(courseMap).map(([id, c]) => [id, [...c.sp]]),
      ),
    },
    stats: {
      totalNodes: Object.keys(courseMap).length,
      byCategory,
    },
  };
}

/**
 * Returns metadata identifiers for all 12 valid (major, placementCombination) pairs.
 */
export function listAvailableConfigurations() {
  const configs = [];
  for (const major of MAJOR_LIST) {
    for (const placementCombination of PLACEMENT_LIST) {
      configs.push({
        key: `${major}+${placementCombination}`,
        major,
        placementCombination,
      });
    }
  }
  return configs;
}

/**
 * Returns all 12 hydrated sequence objects.
 */
export function getAllCourseSequences() {
  return listAvailableConfigurations().map(({ major, placementCombination }) =>
    getCourseSequence(major, placementCombination),
  );
}

/**
 * Builds an explicit dependency graph with HP and SP separated.
 */
export function getDependencyGraph(sequence) {
  const courseMap = new Map();
  const unlocksHpMap = new Map();
  const unlocksSpMap = new Map();

  sequence.semesters.forEach((semEntry) => {
    semEntry.courses.forEach((course) => {
      courseMap.set(course.id, { ...course, semester: semEntry.sem });
      unlocksHpMap.set(course.id, []);
      unlocksSpMap.set(course.id, []);
    });
  });

  sequence.semesters.forEach((semEntry) => {
    semEntry.courses.forEach((course) => {
      (course.hp || []).forEach((pid) => {
        if (unlocksHpMap.has(pid)) unlocksHpMap.get(pid).push(course.id);
      });
      (course.sp || []).forEach((pid) => {
        if (unlocksSpMap.has(pid)) unlocksSpMap.get(pid).push(course.id);
      });
    });
  });

  return { courseMap, unlocksHpMap, unlocksSpMap };
}
