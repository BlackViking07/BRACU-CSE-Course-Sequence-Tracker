import {
  MAJORS,
  PLACEMENT_COMBINATIONS,
  getAllConfigPairs,
  getPlacementsForMajor,
  isValidMajorPlacementPair,
  majorUsesPlacementChoice,
  normalizeMajor,
  normalizePlacementCombination,
} from "../data/constants.js";
import { LEGACY_ID_MIGRATION_MAP } from "../data/legacyCseGridData.js";
import { getCourseSequence } from "../data/sequenceService.js";

export const APP_STORAGE_KEY = "bracu-course-tracker-v2";
export const LEGACY_STORAGE_KEY = "cse-tracker-state";
export const CURRENT_SCHEMA_VERSION = 5;
export const EXPORT_APP_ID = "bracu-course-tracker";
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

let pendingMigrationNotice = null;

export function consumePendingMigrationNotice() {
  const notice = pendingMigrationNotice;
  pendingMigrationNotice = null;
  return notice;
}

const VALID_CONFIG_KEYS = new Set(getAllConfigPairs().map((pair) => pair.key));

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isSafeKey(key) {
  return typeof key === "string" && !UNSAFE_KEYS.has(key);
}

export function createDefaultPlanState() {
  return {
    semesters: [
      { id: "term-1", label: "Planned Sem 1", courseIds: [] },
      { id: "term-2", label: "Planned Sem 2", courseIds: [] },
      { id: "term-3", label: "Planned Sem 3", courseIds: [] },
    ],
  };
}

function createEmptyConfigState() {
  return {
    done: {},
    text: {},
    waived: {},
    plan: createDefaultPlanState(),
  };
}

function sanitizePlanState(rawPlan) {
  if (!isPlainObject(rawPlan) || !Array.isArray(rawPlan.semesters) || rawPlan.semesters.length === 0) {
    return createDefaultPlanState();
  }
  const seenCourseIds = new Set();
  const seenSemIds = new Set();
  const semesters = [];

  rawPlan.semesters.forEach((sem, idx) => {
    if (!isPlainObject(sem)) return;
    let semId =
      typeof sem.id === "string" && sem.id.trim().length > 0 && isSafeKey(sem.id.trim())
        ? sem.id.trim().slice(0, 60)
        : `term-${idx + 1}`;
    while (seenSemIds.has(semId)) {
      semId = `${semId}-${idx + 1}`;
    }
    seenSemIds.add(semId);

    const label =
      typeof sem.label === "string" && sem.label.trim().length > 0
        ? sem.label.trim().slice(0, 60)
        : `Planned Sem ${semesters.length + 1}`;

    const courseIds = [];
    if (Array.isArray(sem.courseIds)) {
      sem.courseIds.forEach((cid) => {
        if (
          typeof cid === "string" &&
          cid.length > 0 &&
          isSafeKey(cid) &&
          !seenCourseIds.has(cid)
        ) {
          seenCourseIds.add(cid);
          courseIds.push(cid);
        }
      });
    }
    semesters.push({ id: semId, label, courseIds });
  });

  if (semesters.length === 0) {
    return createDefaultPlanState();
  }
  return { semesters };
}

function sanitizeBooleanBucket(bucket, applyLegacyMap = false) {
  if (!isPlainObject(bucket)) {
    return {};
  }
  const clean = {};
  Object.entries(bucket).forEach(([k, v]) => {
    if (!isSafeKey(k)) return;
    if (v === true) {
      const key = applyLegacyMap ? LEGACY_ID_MIGRATION_MAP[k] || k : k;
      if (isSafeKey(key)) {
        clean[key] = true;
      }
    }
  });
  return clean;
}

function sanitizeTextBucket(bucket, applyLegacyMap = false) {
  if (!isPlainObject(bucket)) {
    return {};
  }
  const clean = {};
  Object.entries(bucket).forEach(([k, v]) => {
    if (!isSafeKey(k)) return;
    if (typeof v === "string" && v.length > 0) {
      const key = applyLegacyMap ? LEGACY_ID_MIGRATION_MAP[k] || k : k;
      if (isSafeKey(key)) {
        clean[key] = v.slice(0, 120);
      }
    }
  });
  return clean;
}


function getDefaultTheme() {
  try {
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
  } catch {
    // ignore
  }
  return "light";
}

function sanitizeLastPlacements(raw) {
  if (!isPlainObject(raw)) {
    return {};
  }
  const clean = {};
  Object.entries(raw).forEach(([rawMajor, rawPlacement]) => {
    if (!isSafeKey(rawMajor)) return;
    const m = normalizeMajor(rawMajor);
    const p = normalizePlacementCombination(rawPlacement);
    if (m && p && isValidMajorPlacementPair(m, p)) {
      clean[m] = p;
    }
  });
  return clean;
}

export function rememberPlacement(appState, major, placement) {
  if (!isPlainObject(appState)) return;
  const m = normalizeMajor(major);
  const p = normalizePlacementCombination(placement);
  if (!m || !p || !isValidMajorPlacementPair(m, p)) return;
  if (!isPlainObject(appState.lastPlacements)) {
    appState.lastPlacements = {};
  }
  appState.lastPlacements[m] = p;
}

function hasNonEmptyConfigProgress(cfg) {
  if (!isPlainObject(cfg)) return false;
  if (Object.values(cfg.done || {}).some((v) => v === true)) return true;
  if (Object.values(cfg.waived || {}).some((v) => v === true)) return true;
  if (Object.values(cfg.text || {}).some((v) => typeof v === "string" && v.trim().length > 0)) {
    return true;
  }
  return Array.isArray(cfg.plan?.semesters)
    ? cfg.plan.semesters.some((s) => Array.isArray(s?.courseIds) && s.courseIds.length > 0)
    : false;
}

function hasLegacyEeeProgress(cfg) {
  if (hasNonEmptyConfigProgress(cfg)) return true;
  if (
    isPlainObject(cfg?.electiveGroups) &&
    Object.values(cfg.electiveGroups).some(
      (v) => typeof v === "string" && v.trim().length > 0,
    )
  ) {
    return true;
  }
  return false;
}

export function getSavedPlacementForMajor(appState, major) {
  const m = normalizeMajor(major);
  if (!m) return null;
  if (!majorUsesPlacementChoice(m)) {
    return getPlacementsForMajor(m)[0] || null;
  }

  const remembered = normalizePlacementCombination(appState?.lastPlacements?.[m]);
  if (remembered && isValidMajorPlacementPair(m, remembered)) {
    return remembered;
  }

  // Fallback for migrated backups: find a placement config for this major that actually has saved progress
  if (isPlainObject(appState?.configs)) {
    for (const p of getPlacementsForMajor(m)) {
      const cfg = appState.configs[`${m}+${p}`];
      if (hasNonEmptyConfigProgress(cfg)) {
        return p;
      }
    }
  }

  return null;
}

export function createInitialAppState() {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    onboardingCompleted: false,
    major: null,
    placement: null,
    theme: getDefaultTheme(),
    studentName: "",
    lastPlacements: {},
    configs: {},
  };
}

export function hasValidProfile(appState) {
  if (!isPlainObject(appState)) return false;
  const validMajor = normalizeMajor(appState.major);
  const validPlacement = normalizePlacementCombination(appState.placement);
  return Boolean(
    appState.onboardingCompleted === true &&
      validMajor &&
      validPlacement &&
      isValidMajorPlacementPair(validMajor, validPlacement),
  );
}

/**
 * Explicit ordered schema migrations so older saved localStorage records and
 * prior exported backups upgrade cleanly without losing progress.
 */
export const MIGRATIONS = Object.freeze([
  {
    fromVersion: 0,
    toVersion: 1,
    description:
      "Migrate legacy single-track 'cse-tracker-state' (v0) into multi-configuration v1 app state.",
    migrate(legacy) {
      const next = {
        schemaVersion: 1,
        onboardingCompleted: false,
        major: null,
        placement: null,
        theme: getDefaultTheme(),
        studentName: "",
        configs: {},
      };

      if (!isPlainObject(legacy)) {
        return next;
      }

      const migrated = {
        done: sanitizeBooleanBucket(legacy.done, true),
        text: sanitizeTextBucket(legacy.text, true),
        waived: sanitizeBooleanBucket(legacy.waived, true),
      };

      const hasAnyProgress =
        Object.keys(migrated.done).length > 0 ||
        Object.keys(migrated.text).length > 0 ||
        Object.keys(migrated.waived).length > 0;

      if (hasAnyProgress) {
        const waivedMat = !!migrated.waived.MAT092;
        const waivedEng = !!migrated.waived.ENG091;

        let targetPlacement = PLACEMENT_COMBINATIONS.ENG091_MAT092;
        if (waivedMat && waivedEng) {
          targetPlacement = PLACEMENT_COMBINATIONS.ENG101_MAT110;
        } else if (waivedMat) {
          targetPlacement = PLACEMENT_COMBINATIONS.ENG091_MAT110;
        } else if (waivedEng) {
          targetPlacement = PLACEMENT_COMBINATIONS.ENG101_MAT092;
        }

        const key = `${MAJORS.CSE}+${targetPlacement}`;
        next.onboardingCompleted = true;
        next.major = MAJORS.CSE;
        next.placement = targetPlacement;
        next.configs[key] = migrated;
      }

      return next;
    },
  },
  {
    fromVersion: 1,
    toVersion: 2,
    description:
      "Stamp explicit schemaVersion=2 onto bracu-course-tracker-v2 state while preserving profile and per-track configs.",
    migrate(rawV1) {
      if (!isPlainObject(rawV1)) {
        return createInitialAppState();
      }
      return {
        ...rawV1,
        schemaVersion: 2,
      };
    },
  },
  {
    fromVersion: 2,
    toVersion: 3,
    description:
      "Add per-(major, placement) semester planner storage bucket while preserving all completed, waived, and custom course data.",
    migrate(rawV2) {
      if (!isPlainObject(rawV2)) {
        return createInitialAppState();
      }
      const nextConfigs = {};
      if (isPlainObject(rawV2.configs)) {
        Object.entries(rawV2.configs).forEach(([cfgKey, cfgVal]) => {
          if (isSafeKey(cfgKey) && isPlainObject(cfgVal)) {
            nextConfigs[cfgKey] = {
              ...cfgVal,
              plan: sanitizePlanState(cfgVal.plan),
            };
          }
        });
      }
      return {
        ...rawV2,
        schemaVersion: 3,
        configs: nextConfigs,
      };
    },
  },
  {
    fromVersion: 3,
    toVersion: 4,
    description:
      "Support per-major placement configurations while preserving all existing CS and CSE progress, plans, and preferences.",
    migrate(rawV3) {
      if (!isPlainObject(rawV3)) {
        return createInitialAppState();
      }
      return {
        ...rawV3,
        schemaVersion: 4,
      };
    },
  },
  {
    fromVersion: 4,
    toVersion: 5,
    description:
      "Reset EEE+STANDARD progress for the updated BSEEE V3 curriculum while preserving all CS and CSE progress, plans, and preferences.",
    migrate(rawV4) {
      if (!isPlainObject(rawV4)) {
        return createInitialAppState();
      }
      const eeeKey = `${MAJORS.EEE}+${PLACEMENT_COMBINATIONS.STANDARD}`;
      const nextConfigs = {};
      if (isPlainObject(rawV4.configs)) {
        Object.entries(rawV4.configs).forEach(([cfgKey, cfgVal]) => {
          if (cfgKey === eeeKey) {
            return;
          }
          if (isSafeKey(cfgKey) && isPlainObject(cfgVal)) {
            nextConfigs[cfgKey] = { ...cfgVal };
          }
        });
      }
      return {
        ...rawV4,
        schemaVersion: 5,
        configs: nextConfigs,
      };
    },
  },
]);

export function migrateAppState(rawState, fromVersion) {
  let version = fromVersion;
  let current = rawState;
  const applied = [];

  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS.find((m) => m.fromVersion === version);
    if (!step) {
      throw new Error(
        `No migration path defined from schema version ${version} to ${CURRENT_SCHEMA_VERSION}.`,
      );
    }
    current = step.migrate(current);
    version = step.toVersion;
    applied.push({
      fromVersion: step.fromVersion,
      toVersion: step.toVersion,
      description: step.description,
    });
  }

  return {
    state: current,
    fromVersion,
    toVersion: version,
    appliedMigrations: applied,
  };
}

function sanitizeAppState(parsed) {
  const base = createInitialAppState();
  if (!isPlainObject(parsed)) return base;

  const theme = parsed.theme === "dark" ? "dark" : "light";
  const studentName =
    typeof parsed.studentName === "string"
      ? parsed.studentName.slice(0, 100)
      : "";
  const configs = {};

  if (isPlainObject(parsed.configs)) {
    Object.entries(parsed.configs).forEach(([cfgKey, cfgVal]) => {
      if (VALID_CONFIG_KEYS.has(cfgKey) && isPlainObject(cfgVal)) {
        configs[cfgKey] = {
          done: sanitizeBooleanBucket(cfgVal.done, false),
          text: sanitizeTextBucket(cfgVal.text, false),
          waived: sanitizeBooleanBucket(cfgVal.waived, false),
          plan: sanitizePlanState(cfgVal.plan),
        };
      }
    });
  }

  const validMajor = normalizeMajor(parsed.major);
  const validPlacement = normalizePlacementCombination(parsed.placement);
  const explicitCompleted = parsed.onboardingCompleted !== false;
  const isProfileValid = Boolean(
    explicitCompleted &&
      validMajor &&
      validPlacement &&
      isValidMajorPlacementPair(validMajor, validPlacement),
  );

  const lastPlacements = sanitizeLastPlacements(parsed.lastPlacements);
  if (isProfileValid && !lastPlacements[validMajor]) {
    lastPlacements[validMajor] = validPlacement;
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    onboardingCompleted: isProfileValid,
    major: isProfileValid ? validMajor : null,
    placement: isProfileValid ? validPlacement : null,
    theme,
    studentName,
    lastPlacements,
    configs,
  };
}

/**
 * Loads saved state from localStorage safely.
 * Runs explicit versioned migrations, keeps progress strictly isolated per
 * (major, placement) key, and sanitizes all completion buckets.
 */
export function loadAppState(
  storage = typeof localStorage !== "undefined" ? localStorage : null,
) {
  const base = createInitialAppState();
  if (!storage) return base;

  try {
    const rawV2 = storage.getItem(APP_STORAGE_KEY);
    if (rawV2 !== null) {
      const parsed = JSON.parse(rawV2);
      if (isPlainObject(parsed)) {
        const detectedVersion = Number.isInteger(parsed.schemaVersion)
          ? parsed.schemaVersion
          : 1;
        let upgraded = parsed;
        if (detectedVersion >= 0 && detectedVersion < CURRENT_SCHEMA_VERSION) {
          const migrationResult = migrateAppState(parsed, detectedVersion);
          upgraded = migrationResult.state;
          const ranV4ToV5 = migrationResult.appliedMigrations.some(
            (m) => m.fromVersion === 4 && m.toVersion === 5,
          );
          const eeeKey = `${MAJORS.EEE}+${PLACEMENT_COMBINATIONS.STANDARD}`;
          if (
            ranV4ToV5 &&
            (hasLegacyEeeProgress(parsed.configs?.[eeeKey]) ||
              normalizeMajor(parsed.major) === MAJORS.EEE)
          ) {
            pendingMigrationNotice =
              "EEE curriculum updated to BSEEE V3, EEE progress was reset.";
          }
        }
        return sanitizeAppState(upgraded);
      }
      return base;
    }

    // Legacy fallback migration from GitHub repo's "cse-tracker-state" (v0 -> v1 -> v2)
    const rawLegacy = storage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy);
      if (isPlainObject(legacy)) {
        const { state: upgraded } = migrateAppState(legacy, 0);
        return sanitizeAppState(upgraded);
      }
    }
  } catch (err) {
    console.error(
      "Could not parse saved profile from localStorage; resetting safely.",
      err,
    );
    return createInitialAppState();
  }

  return base;
}

export function saveAppState(
  appState,
  storage = typeof localStorage !== "undefined" ? localStorage : null,
) {
  if (!storage) return false;
  try {
    const payload = {
      ...appState,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };
    storage.setItem(APP_STORAGE_KEY, JSON.stringify(payload));
    const legacyKey = `${MAJORS.CSE}+${PLACEMENT_COMBINATIONS.ENG091_MAT092}`;
    if (payload.configs?.[legacyKey]) {
      storage.setItem(
        LEGACY_STORAGE_KEY,
        JSON.stringify(payload.configs[legacyKey]),
      );
    }
    return true;
  } catch (err) {
    console.error("Failed to persist course progress:", err);
    return false;
  }
}

export function buildExportPayload(appState) {
  const sanitized = sanitizeAppState(appState);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: EXPORT_APP_ID,
    appState: sanitized,
  };
}

function summarizeConfigCounts(cfg) {
  const doneCount = Object.values(cfg?.done || {}).filter((v) => v === true).length;
  const waivedCount = Object.values(cfg?.waived || {}).filter((v) => v === true).length;
  const textCount = Object.values(cfg?.text || {}).filter(
    (v) => typeof v === "string" && v.trim().length > 0,
  ).length;
  const plannedCount = (cfg?.plan?.semesters || []).reduce(
    (sum, s) => sum + (Array.isArray(s?.courseIds) ? s.courseIds.length : 0),
    0,
  );
  return { doneCount, waivedCount, textCount, plannedCount };
}

function assertNoUnsafeKeys(obj, contextLabel) {
  for (const key of Object.keys(obj)) {
    if (!isSafeKey(key)) {
      throw new Error(`Unsafe property key "${key}" found in ${contextLabel}.`);
    }
  }
}

function validateStrictBucket({
  bucket,
  bucketType,
  cfgKey,
  courseMap,
  warnings,
}) {
  if (bucket === undefined) {
    return {};
  }
  if (!isPlainObject(bucket)) {
    throw new Error(
      `Invalid "${bucketType}" bucket for "${cfgKey}": expected an object.`,
    );
  }
  assertNoUnsafeKeys(bucket, `${cfgKey}.${bucketType}`);

  const clean = {};
  for (const [courseId, val] of Object.entries(bucket)) {
    if (bucketType === "text") {
      if (typeof val !== "string") {
        throw new Error(
          `Invalid value for "${courseId}" in "${cfgKey}.text": expected string.`,
        );
      }
    } else {
      if (typeof val !== "boolean") {
        throw new Error(
          `Invalid value for "${courseId}" in "${cfgKey}.${bucketType}": expected boolean.`,
        );
      }
    }

    if (!Object.prototype.hasOwnProperty.call(courseMap, courseId)) {
      warnings.push(
        `Dropped unknown course ID "${courseId}" from ${cfgKey} (${bucketType}).`,
      );
      continue;
    }

    if (bucketType === "text") {
      if (val.length > 0) {
        clean[courseId] = val.slice(0, 120);
      }
    } else if (val === true) {
      clean[courseId] = true;
    }
  }

  return clean;
}


function validateStrictPlan({
  rawPlan,
  cfgKey,
  sequence,
  cleanDone,
  cleanWaived,
  warnings,
}) {
  if (rawPlan === undefined) {
    return createDefaultPlanState();
  }
  if (!isPlainObject(rawPlan) || !Array.isArray(rawPlan.semesters)) {
    throw new Error(
      `Invalid "plan" object for "${cfgKey}": expected { semesters: [...] }.`,
    );
  }
  assertNoUnsafeKeys(rawPlan, `${cfgKey}.plan`);

  if (rawPlan.semesters.length === 0) {
    return createDefaultPlanState();
  }

  const seenCourseIds = new Set();
  const seenSemIds = new Set();
  const semesters = [];

  rawPlan.semesters.forEach((sem, idx) => {
    if (!isPlainObject(sem)) {
      throw new Error(
        `Invalid semester entry at ${cfgKey}.plan.semesters[${idx}]: expected an object.`,
      );
    }
    assertNoUnsafeKeys(sem, `${cfgKey}.plan.semesters[${idx}]`);

    if (typeof sem.id !== "string" || sem.id.trim().length === 0) {
      throw new Error(
        `Invalid semester id at ${cfgKey}.plan.semesters[${idx}]: expected non-empty string.`,
      );
    }
    if (!isSafeKey(sem.id.trim())) {
      throw new Error(
        `Unsafe semester id "${sem.id}" at ${cfgKey}.plan.semesters[${idx}].`,
      );
    }
    if (typeof sem.label !== "string" || sem.label.trim().length === 0) {
      throw new Error(
        `Invalid semester label at ${cfgKey}.plan.semesters[${idx}]: expected non-empty string.`,
      );
    }
    if (!Array.isArray(sem.courseIds)) {
      throw new Error(
        `Invalid courseIds at ${cfgKey}.plan.semesters[${idx}]: expected array.`,
      );
    }

    let semId = sem.id.trim().slice(0, 60);
    while (seenSemIds.has(semId)) {
      semId = `${semId}-${idx + 1}`;
    }
    seenSemIds.add(semId);

    const cleanCourseIds = [];
    for (const cid of sem.courseIds) {
      if (typeof cid !== "string" || !isSafeKey(cid)) {
        throw new Error(
          `Invalid courseId entry in ${cfgKey}.plan.semesters[${idx}]: expected safe string.`,
        );
      }
      if (!Object.prototype.hasOwnProperty.call(sequence.courseMap, cid)) {
        warnings.push(
          `Dropped unknown course ID "${cid}" from ${cfgKey} (plan).`,
        );
        continue;
      }
      if (seenCourseIds.has(cid)) {
        warnings.push(
          `Dropped duplicate planned course "${cid}" from ${cfgKey} (${sem.label.trim()}).`,
        );
        continue;
      }
      if (cleanDone[cid] === true || cleanWaived[cid] === true) {
        continue;
      }
      seenCourseIds.add(cid);
      cleanCourseIds.push(cid);
    }

    semesters.push({
      id: semId,
      label: sem.label.trim().slice(0, 60),
      courseIds: cleanCourseIds,
    });
  });

  // Enforce hard-prerequisite ordering across imported planned semesters
  let changed = true;
  while (changed) {
    changed = false;
    const semIndexByCourse = new Map();
    semesters.forEach((s, idx) => {
      s.courseIds.forEach((cid) => semIndexByCourse.set(cid, idx));
    });

    semesters.forEach((s, semIdx) => {
      const kept = [];
      for (const cid of s.courseIds) {
        const course = sequence.courseMap[cid];
        const hpOk = (course?.hp || []).every((pid) => {
          if (cleanDone[pid] === true || cleanWaived[pid] === true) return true;
          const pSem = semIndexByCourse.get(pid);
          return pSem !== undefined && pSem < semIdx;
        });
        if (!hpOk) {
          warnings.push(
            `Dropped planned course "${cid}" from ${cfgKey} (${s.label}) due to unmet hard prerequisite order.`,
          );
          changed = true;
        } else {
          kept.push(cid);
        }
      }
      s.courseIds = kept;
    });
  }

  return { semesters };
}

/**
 * Strictly validates an untrusted JSON export file before showing the confirmation preview.
 * - Rejects invalid JSON, missing/unsupported schemaVersion, invalid timestamp,
 *   invalid major/placement keys, non-boolean done/waived values, and non-string text values.
 * - Drops unknown course IDs with explicit warnings.
 */
export function validateAndPrepareImport(rawJsonText, currentAppState) {
  try {
    if (typeof rawJsonText !== "string" || rawJsonText.trim().length === 0) {
      return { ok: false, error: "File is empty." };
    }
    if (rawJsonText.length > MAX_IMPORT_BYTES) {
      return { ok: false, error: "File exceeds the 2 MB import limit." };
    }

    let parsed;
    try {
      parsed = JSON.parse(rawJsonText);
    } catch {
      return { ok: false, error: "File is not valid JSON." };
    }

    if (!isPlainObject(parsed)) {
      return { ok: false, error: "JSON root must be an object." };
    }
    assertNoUnsafeKeys(parsed, "root");

    // 1. Validate schema version strictly
    if (!Number.isInteger(parsed.schemaVersion)) {
      return {
        ok: false,
        error: "Missing or non-integer schemaVersion in import file.",
      };
    }
    if (
      parsed.schemaVersion < 1 ||
      parsed.schemaVersion > CURRENT_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        error: `Unsupported schemaVersion "${parsed.schemaVersion}". Supported versions: 1–${CURRENT_SCHEMA_VERSION}.`,
      };
    }

    // 2. Validate export timestamp
    if (
      typeof parsed.exportedAt !== "string" ||
      Number.isNaN(Date.parse(parsed.exportedAt))
    ) {
      return {
        ok: false,
        error: "Missing or invalid exportedAt timestamp.",
      };
    }

    // 3. Validate full appState envelope
    if (!isPlainObject(parsed.appState)) {
      return {
        ok: false,
        error: "Missing or invalid appState object in export file.",
      };
    }
    assertNoUnsafeKeys(parsed.appState, "appState");

    let candidateState = parsed.appState;
    if (
      candidateState.schemaVersion !== undefined &&
      (!Number.isInteger(candidateState.schemaVersion) ||
        candidateState.schemaVersion < 1 ||
        candidateState.schemaVersion > CURRENT_SCHEMA_VERSION)
    ) {
      return {
        ok: false,
        error: `Invalid appState.schemaVersion "${candidateState.schemaVersion}".`,
      };
    }

    if (parsed.schemaVersion < CURRENT_SCHEMA_VERSION) {
      candidateState = migrateAppState(
        candidateState,
        parsed.schemaVersion,
      ).state;
    }

    // 4. Validate active major / placement / profile fields
    if (
      candidateState.onboardingCompleted !== undefined &&
      typeof candidateState.onboardingCompleted !== "boolean"
    ) {
      return {
        ok: false,
        error: "Invalid appState.onboardingCompleted: expected boolean.",
      };
    }

    let normalizedMajor = null;
    if (candidateState.major !== null && candidateState.major !== undefined) {
      normalizedMajor = normalizeMajor(candidateState.major);
      if (!normalizedMajor) {
        return {
          ok: false,
          error: `Invalid major "${String(candidateState.major)}". Expected CS, CSE, or EEE.`,
        };
      }
    }

    let normalizedPlacement = null;
    if (
      candidateState.placement !== null &&
      candidateState.placement !== undefined
    ) {
      normalizedPlacement = normalizePlacementCombination(
        candidateState.placement,
      );
      if (!normalizedPlacement) {
        return {
          ok: false,
          error: `Invalid placement "${String(candidateState.placement)}".`,
        };
      }
    }

    if (
      normalizedMajor &&
      normalizedPlacement &&
      !isValidMajorPlacementPair(normalizedMajor, normalizedPlacement)
    ) {
      return {
        ok: false,
        error: `Invalid major and placement pair "${normalizedMajor} + ${normalizedPlacement}".`,
      };
    }

    if (
      candidateState.onboardingCompleted === true &&
      (!normalizedMajor ||
        !normalizedPlacement ||
        !isValidMajorPlacementPair(normalizedMajor, normalizedPlacement))
    ) {
      return {
        ok: false,
        error:
          "Completed profile requires valid major and placement values.",
      };
    }

    if (
      candidateState.theme !== undefined &&
      candidateState.theme !== "light" &&
      candidateState.theme !== "dark"
    ) {
      return {
        ok: false,
        error: `Invalid theme "${String(candidateState.theme)}". Expected "light" or "dark".`,
      };
    }

    if (
      candidateState.studentName !== undefined &&
      typeof candidateState.studentName !== "string"
    ) {
      return {
        ok: false,
        error: "Invalid studentName: expected string.",
      };
    }

    // 5. Validate configs map and every major+placement key & bucket
    if (!isPlainObject(candidateState.configs)) {
      return {
        ok: false,
        error: "Missing or invalid appState.configs object.",
      };
    }
    assertNoUnsafeKeys(candidateState.configs, "appState.configs");

    const warnings = [];
    const eeeKey = `${MAJORS.EEE}+${PLACEMENT_COMBINATIONS.STANDARD}`;
    if (
      parsed.schemaVersion < 5 &&
      hasLegacyEeeProgress(parsed.appState.configs?.[eeeKey])
    ) {
      warnings.push(
        "Reset legacy EEE progress from older backup for BSEEE V3 compatibility.",
      );
    }
    const cleanConfigs = {};

    for (const [cfgKey, cfgVal] of Object.entries(candidateState.configs)) {
      if (!VALID_CONFIG_KEYS.has(cfgKey)) {
        return {
          ok: false,
          error: `Invalid configuration key "${cfgKey}" in appState.configs.`,
        };
      }
      if (!isPlainObject(cfgVal)) {
        return {
          ok: false,
          error: `Invalid configuration value for "${cfgKey}": expected object.`,
        };
      }
      assertNoUnsafeKeys(cfgVal, `appState.configs.${cfgKey}`);

      const [cfgMajor, cfgPlacement] = cfgKey.split("+");
      const sequence = getCourseSequence(cfgMajor, cfgPlacement);

      const cleanDone = validateStrictBucket({
        bucket: cfgVal.done,
        bucketType: "done",
        cfgKey,
        courseMap: sequence.courseMap,
        warnings,
      });
      const cleanWaived = validateStrictBucket({
        bucket: cfgVal.waived,
        bucketType: "waived",
        cfgKey,
        courseMap: sequence.courseMap,
        warnings,
      });
      const cleanText = validateStrictBucket({
        bucket: cfgVal.text,
        bucketType: "text",
        cfgKey,
        courseMap: sequence.courseMap,
        warnings,
      });
      if (
        isPlainObject(cfgVal.electiveGroups) &&
        Object.keys(cfgVal.electiveGroups).length > 0
      ) {
        warnings.push(
          `Ignored legacy electiveGroups field from ${cfgKey} (removed in BSEEE V3).`,
        );
      }
      const cleanPlan = validateStrictPlan({
        rawPlan: cfgVal.plan,
        cfgKey,
        sequence,
        cleanDone,
        cleanWaived,
        warnings,
      });

      cleanConfigs[cfgKey] = {
        done: cleanDone,
        text: cleanText,
        waived: cleanWaived,
        plan: cleanPlan,
      };
    }

    if (candidateState.lastPlacements !== undefined) {
      if (!isPlainObject(candidateState.lastPlacements)) {
        return {
          ok: false,
          error: "Invalid appState.lastPlacements: expected an object.",
        };
      }
      assertNoUnsafeKeys(candidateState.lastPlacements, "appState.lastPlacements");
      for (const [mKey, pVal] of Object.entries(candidateState.lastPlacements)) {
        const m = normalizeMajor(mKey);
        const p = normalizePlacementCombination(pVal);
        if (!m || !p || !isValidMajorPlacementPair(m, p)) {
          return {
            ok: false,
            error: `Invalid lastPlacements entry "${mKey}: ${String(pVal)}".`,
          };
        }
      }
    }

    const explicitCompleted = candidateState.onboardingCompleted !== false;
    const isProfileValid = Boolean(
      explicitCompleted && normalizedMajor && normalizedPlacement,
    );
    const cleanLastPlacements = sanitizeLastPlacements(candidateState.lastPlacements);
    if (isProfileValid && !cleanLastPlacements[normalizedMajor]) {
      cleanLastPlacements[normalizedMajor] = normalizedPlacement;
    }

    const preparedAppState = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      onboardingCompleted: isProfileValid,
      major: isProfileValid ? normalizedMajor : null,
      placement: isProfileValid ? normalizedPlacement : null,
      theme:
        candidateState.theme === "dark" || candidateState.theme === "light"
          ? candidateState.theme
          : currentAppState?.theme === "dark"
            ? "dark"
            : "light",
      studentName:
        typeof candidateState.studentName === "string"
          ? candidateState.studentName.slice(0, 100)
          : "",
      lastPlacements: cleanLastPlacements,
      configs: cleanConfigs,
    };

    // 6. Build replacement preview diff against currentAppState
    const allTrackKeys = Array.from(
      new Set([
        ...Object.keys(currentAppState?.configs || {}),
        ...Object.keys(preparedAppState.configs),
      ]),
    ).filter((k) => VALID_CONFIG_KEYS.has(k));

    const trackDiffs = allTrackKeys
      .map((key) => {
        const currentCfg = currentAppState?.configs?.[key];
        const incomingCfg = preparedAppState.configs?.[key];
        const currentCounts = summarizeConfigCounts(currentCfg);
        const incomingCounts = summarizeConfigCounts(incomingCfg);
        const hasCurrent =
          Boolean(currentCfg) &&
          (currentCounts.doneCount > 0 ||
            currentCounts.waivedCount > 0 ||
            currentCounts.textCount > 0 ||
            currentCounts.plannedCount > 0);
        const hasIncoming =
          Boolean(incomingCfg) &&
          (incomingCounts.doneCount > 0 ||
            incomingCounts.waivedCount > 0 ||
            incomingCounts.textCount > 0 ||
            incomingCounts.plannedCount > 0);

        return {
          key,
          hasCurrent,
          hasIncoming,
          current: currentCounts,
          incoming: incomingCounts,
        };
      })
      .filter((row) => row.hasCurrent || row.hasIncoming);

    return {
      ok: true,
      sourceSchemaVersion: parsed.schemaVersion,
      exportedAt: parsed.exportedAt,
      appState: preparedAppState,
      warnings,
      preview: {
        currentMajor: currentAppState?.major || null,
        currentPlacement: currentAppState?.placement || null,
        currentName: currentAppState?.studentName || "",
        incomingMajor: preparedAppState.major,
        incomingPlacement: preparedAppState.placement,
        incomingName: preparedAppState.studentName,
        incomingTheme: preparedAppState.theme,
        importedTrackCount: Object.keys(preparedAppState.configs).length,
        trackDiffs,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || "Invalid import file.",
    };
  }
}

export function getConfigKey(major, placement) {
  return `${major}+${placement}`;
}

export function getConfigState(appState, major, placement) {
  if (!major || !placement) return createEmptyConfigState();
  const key = getConfigKey(major, placement);
  if (!appState.configs[key]) {
    appState.configs[key] = createEmptyConfigState();
  }
  return appState.configs[key];
}

export function resetConfigState(
  appState,
  major,
  placement,
  storage = typeof localStorage !== "undefined" ? localStorage : null,
) {
  if (!major || !placement) return;
  const key = getConfigKey(major, placement);
  appState.configs[key] = createEmptyConfigState();
  saveAppState(appState, storage);
}
