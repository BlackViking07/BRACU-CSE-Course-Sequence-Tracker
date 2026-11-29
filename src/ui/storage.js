import {
  MAJORS,
  MAJOR_LIST,
  PLACEMENT_COMBINATIONS,
  PLACEMENT_LIST,
  normalizeMajor,
  normalizePlacementCombination,
} from "../data/constants.js";
import { LEGACY_ID_MIGRATION_MAP } from "../data/legacyCseGridData.js";

export const APP_STORAGE_KEY = "bracu-course-tracker-v2";
export const LEGACY_STORAGE_KEY = "cse-tracker-state";

const VALID_CONFIG_KEYS = new Set(
  MAJOR_LIST.flatMap((m) => PLACEMENT_LIST.map((p) => `${m}+${p}`)),
);

function createEmptyConfigState() {
  return {
    done: {},
    text: {},
    waived: {},
  };
}

function sanitizeBooleanBucket(bucket, applyLegacyMap = false) {
  if (!bucket || typeof bucket !== "object" || Array.isArray(bucket)) {
    return {};
  }
  const clean = {};
  Object.entries(bucket).forEach(([k, v]) => {
    if (v === true) {
      const key = applyLegacyMap ? LEGACY_ID_MIGRATION_MAP[k] || k : k;
      clean[key] = true;
    }
  });
  return clean;
}

function sanitizeTextBucket(bucket, applyLegacyMap = false) {
  if (!bucket || typeof bucket !== "object" || Array.isArray(bucket)) {
    return {};
  }
  const clean = {};
  Object.entries(bucket).forEach(([k, v]) => {
    if (typeof v === "string" && v.length > 0) {
      const key = applyLegacyMap ? LEGACY_ID_MIGRATION_MAP[k] || k : k;
      clean[key] = v;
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

export function createInitialAppState() {
  return {
    onboardingCompleted: false,
    major: null,
    placement: null,
    theme: getDefaultTheme(),
    studentName: "",
    configs: {},
  };
}

export function hasValidProfile(appState) {
  if (!appState || typeof appState !== "object") return false;
  const validMajor = normalizeMajor(appState.major);
  const validPlacement = normalizePlacementCombination(appState.placement);
  return Boolean(
    appState.onboardingCompleted === true && validMajor && validPlacement,
  );
}

/**
 * Loads saved state from localStorage safely.
 * Keeps progress strictly isolated per (major, placement) key and sanitizes
 * all completion buckets to prevent duplicate or malformed entries.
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
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const theme = parsed.theme === "dark" ? "dark" : "light";
        const studentName =
          typeof parsed.studentName === "string" ? parsed.studentName : "";
        const configs = {};

        if (
          parsed.configs &&
          typeof parsed.configs === "object" &&
          !Array.isArray(parsed.configs)
        ) {
          Object.entries(parsed.configs).forEach(([cfgKey, cfgVal]) => {
            if (
              VALID_CONFIG_KEYS.has(cfgKey) &&
              cfgVal &&
              typeof cfgVal === "object" &&
              !Array.isArray(cfgVal)
            ) {
              configs[cfgKey] = {
                done: sanitizeBooleanBucket(cfgVal.done, false),
                text: sanitizeTextBucket(cfgVal.text, false),
                waived: sanitizeBooleanBucket(cfgVal.waived, false),
              };
            }
          });
        }

        const validMajor = normalizeMajor(parsed.major);
        const validPlacement = normalizePlacementCombination(parsed.placement);
        const explicitCompleted = parsed.onboardingCompleted !== false;
        const isProfileValid = Boolean(
          explicitCompleted && validMajor && validPlacement,
        );

        return {
          onboardingCompleted: isProfileValid,
          major: isProfileValid ? validMajor : null,
          placement: isProfileValid ? validPlacement : null,
          theme,
          studentName,
          configs,
        };
      }
      return base;
    }

    // Legacy fallback migration from GitHub repo's "cse-tracker-state"
    const rawLegacy = storage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy);
      if (legacy && typeof legacy === "object" && !Array.isArray(legacy)) {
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
          base.onboardingCompleted = true;
          base.major = MAJORS.CSE;
          base.placement = targetPlacement;
          base.configs[key] = migrated;
        }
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
    storage.setItem(APP_STORAGE_KEY, JSON.stringify(appState));
    const legacyKey = `${MAJORS.CSE}+${PLACEMENT_COMBINATIONS.ENG091_MAT092}`;
    if (appState.configs?.[legacyKey]) {
      storage.setItem(
        LEGACY_STORAGE_KEY,
        JSON.stringify(appState.configs[legacyKey]),
      );
    }
    return true;
  } catch (err) {
    console.error("Failed to persist course progress:", err);
    return false;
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
