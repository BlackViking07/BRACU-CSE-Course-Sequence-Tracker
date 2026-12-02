import test from "node:test";
import assert from "node:assert/strict";

import {
  APP_STORAGE_KEY,
  CURRENT_SCHEMA_VERSION,
  LEGACY_STORAGE_KEY,
  buildExportPayload,
  consumePendingMigrationNotice,
  createInitialAppState,
  getConfigState,
  loadAppState,
  migrateAppState,
  resetConfigState,
  saveAppState,
  validateAndPrepareImport,
} from "../src/ui/storage.js";

function createMemoryStorage(initialEntries = {}) {
  const store = new Map(Object.entries(initialEntries));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      store.set(k, String(v));
    },
    _store: store,
  };
}

test("loadAppState returns clean initial state on empty or corrupted storage", () => {
  const emptyLoaded = loadAppState(createMemoryStorage());
  assert.equal(emptyLoaded.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(emptyLoaded.onboardingCompleted, false);
  assert.equal(emptyLoaded.major, null);
  assert.equal(emptyLoaded.placement, null);

  const corruptLoaded = loadAppState(
    createMemoryStorage({ [APP_STORAGE_KEY]: "{not-valid-json" }),
  );
  assert.equal(corruptLoaded.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(corruptLoaded.onboardingCompleted, false);
});

test("loadAppState migrates legacy v0 storage and maps legacy node IDs", () => {
  const legacyPayload = {
    done: {
      CSE110: true,
      FINALTHESIS: true,
      CSE111: "not-a-boolean",
    },
    text: {
      GEN_R4: "HUM101",
      DEVEMB101: "DEV101 Custom",
      BAD_NUM: 12345,
    },
    waived: {
      ENG091: true,
    },
  };

  const mem = createMemoryStorage({
    [LEGACY_STORAGE_KEY]: JSON.stringify(legacyPayload),
  });
  const loaded = loadAppState(mem);

  assert.equal(loaded.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(loaded.onboardingCompleted, true);
  assert.equal(loaded.major, "CSE");
  assert.equal(loaded.placement, "ENG101_MAT092");

  const cfg = loaded.configs["CSE+ENG101_MAT092"];
  assert.ok(cfg);
  assert.equal(cfg.done.CSE110, true);
  assert.equal(cfg.done.CSE400, true);
  assert.equal(cfg.done.CSE111, undefined);
  assert.equal(cfg.text.GENED_4, "HUM101");
  assert.equal(cfg.text.DEV101, "DEV101 Custom");
  assert.equal(cfg.text.BAD_NUM, undefined);
  assert.equal(cfg.waived.ENG091, true);
  assert.equal(cfg.plan.semesters.length, 3);
});

test("migrateAppState upgrades v2 state to v3 while keeping existing progress intact", () => {
  const v2State = {
    schemaVersion: 2,
    onboardingCompleted: true,
    major: "CS",
    placement: "ENG102_MAT110",
    theme: "dark",
    studentName: "Rahim",
    configs: {
      "CS+ENG102_MAT110": {
        done: { CSE110: true, ENG102: true },
        text: { ELEC_1: "CSE425" },
        waived: {},
      },
    },
  };

  const upgraded = migrateAppState(v2State, 2);
  assert.equal(upgraded.toVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(upgraded.state.schemaVersion, CURRENT_SCHEMA_VERSION);
  const cfg = upgraded.state.configs["CS+ENG102_MAT110"];
  assert.equal(cfg.done.CSE110, true);
  assert.equal(cfg.done.ENG102, true);
  assert.equal(cfg.text.ELEC_1, "CSE425");
  assert.equal(cfg.plan.semesters.length, 3);
});

test("migrateAppState upgrades v3 state to v5 and loadAppState preserves CS and CSE progress untouched", () => {
  const v3State = {
    schemaVersion: 3,
    onboardingCompleted: true,
    major: "CSE",
    placement: "ENG101_MAT110",
    theme: "dark",
    studentName: "Tasnim",
    configs: {
      "CSE+ENG101_MAT110": {
        done: { CSE110: true, MAT110: true },
        text: { GENED_4: "SOC101" },
        waived: { ENG091: true },
        plan: {
          semesters: [
            { id: "term-1", label: "Planned Sem 1", courseIds: ["CSE111"] },
            { id: "term-2", label: "Planned Sem 2", courseIds: ["CSE220"] },
          ],
        },
      },
      "CS+ENG102_MAT110": {
        done: { ENG102: true },
        text: {},
        waived: {},
        plan: {
          semesters: [{ id: "term-1", label: "Planned Sem 1", courseIds: [] }],
        },
      },
    },
  };

  const upgraded = migrateAppState(v3State, 3);
  assert.equal(upgraded.fromVersion, 3);
  assert.equal(upgraded.toVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(upgraded.state.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(upgraded.state.configs["CSE+ENG101_MAT110"].done.CSE110, true);
  assert.deepEqual(
    upgraded.state.configs["CSE+ENG101_MAT110"].plan.semesters[0].courseIds,
    ["CSE111"],
  );
  assert.equal(upgraded.state.configs["CS+ENG102_MAT110"].done.ENG102, true);

  const mem = createMemoryStorage({
    [APP_STORAGE_KEY]: JSON.stringify(v3State),
  });
  const loaded = loadAppState(mem);
  assert.equal(loaded.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(loaded.major, "CSE");
  assert.equal(loaded.placement, "ENG101_MAT110");
  assert.equal(loaded.theme, "dark");
  assert.equal(loaded.studentName, "Tasnim");
  assert.equal(loaded.configs["CSE+ENG101_MAT110"].done.MAT110, true);
  assert.equal(loaded.configs["CSE+ENG101_MAT110"].text.GENED_4, "SOC101");
  assert.equal(loaded.configs["CSE+ENG101_MAT110"].waived.ENG091, true);
  assert.deepEqual(
    loaded.configs["CSE+ENG101_MAT110"].plan.semesters[1].courseIds,
    ["CSE220"],
  );
  assert.equal(loaded.configs["CS+ENG102_MAT110"].done.ENG102, true);
  assert.equal(consumePendingMigrationNotice(), null);
});

test("v4 -> v5 migration resets old EEE+STANDARD progress with one-time notice while preserving CS and CSE", () => {
  consumePendingMigrationNotice();
  const v4State = {
    schemaVersion: 4,
    onboardingCompleted: true,
    major: "EEE",
    placement: "STANDARD",
    theme: "light",
    studentName: "Amina",
    configs: {
      "EEE+STANDARD": {
        done: { PHY111: true, EEE201: true, EEE401: true },
        text: { COMA_1: "ECO101", ELEC_1: "EEE411" },
        waived: {},
        electiveGroups: { ELEC_1: "Power" },
        plan: {
          semesters: [{ id: "term-1", label: "Planned Sem 1", courseIds: ["EEE205"] }],
        },
      },
      "CSE+ENG101_MAT110": {
        done: { CSE110: true },
        text: { GENED_4: "HIS101" },
        waived: {},
        plan: {
          semesters: [{ id: "term-1", label: "Planned Sem 1", courseIds: ["CSE111"] }],
        },
      },
    },
  };

  const mem = createMemoryStorage({
    [APP_STORAGE_KEY]: JSON.stringify(v4State),
  });
  const loaded = loadAppState(mem);
  assert.equal(loaded.schemaVersion, 5);
  assert.equal(loaded.major, "EEE");
  assert.equal(loaded.placement, "STANDARD");
  assert.equal(loaded.configs["EEE+STANDARD"], undefined);
  assert.equal(loaded.configs["CSE+ENG101_MAT110"].done.CSE110, true);
  assert.equal(loaded.configs["CSE+ENG101_MAT110"].text.GENED_4, "HIS101");
  assert.equal(
    consumePendingMigrationNotice(),
    "EEE curriculum updated to BSEEE V3, EEE progress was reset.",
  );
  assert.equal(consumePendingMigrationNotice(), null);
});

test("progress remains isolated per (major, placement) configuration", () => {
  const mem = createMemoryStorage();
  const state = createInitialAppState();
  state.onboardingCompleted = true;
  state.major = "CSE";
  state.placement = "ENG091_MAT092";

  const cseCfg = getConfigState(state, "CSE", "ENG091_MAT092");
  cseCfg.done.CSE110 = true;

  const csCfg = getConfigState(state, "CS", "ENG102_MAT110");
  csCfg.done.ENG102 = true;

  saveAppState(state, mem);
  resetConfigState(state, "CSE", "ENG091_MAT092", mem);

  const reloaded = loadAppState(mem);
  assert.equal(reloaded.configs["CSE+ENG091_MAT092"].done.CSE110, undefined);
  assert.equal(reloaded.configs["CS+ENG102_MAT110"].done.ENG102, true);
});

test("validateAndPrepareImport validates strictly, drops unknown IDs with warnings, and rejects malformed files", () => {
  const current = createInitialAppState();
  current.onboardingCompleted = true;
  current.major = "CS";
  current.placement = "ENG101_MAT110";
  const cfg = getConfigState(current, "CS", "ENG101_MAT110");
  cfg.done.CSE110 = true;
  cfg.plan.semesters[0].courseIds.push("CSE111");

  const exported = buildExportPayload(current);
  assert.equal(exported.schemaVersion, CURRENT_SCHEMA_VERSION);

  // Valid round-trip
  const validRes = validateAndPrepareImport(JSON.stringify(exported), current);
  assert.equal(validRes.ok, true);
  assert.equal(validRes.warnings.length, 0);
  assert.equal(validRes.appState.configs["CS+ENG101_MAT110"].done.CSE110, true);
  assert.deepEqual(
    validRes.appState.configs["CS+ENG101_MAT110"].plan.semesters[0].courseIds,
    ["CSE111"],
  );

  // Drops unknown course IDs & invalid-HP planned courses with warnings
  const withUnknown = structuredClone(exported);
  withUnknown.appState.configs["CS+ENG101_MAT110"].done.NONEXISTENT_999 = true;
  withUnknown.appState.configs["CS+ENG101_MAT110"].plan.semesters[0].courseIds.push("FAKE_101");
  const warnRes = validateAndPrepareImport(JSON.stringify(withUnknown), current);
  assert.equal(warnRes.ok, true);
  assert.equal(warnRes.warnings.length, 2);
  assert.equal(
    warnRes.appState.configs["CS+ENG101_MAT110"].done.NONEXISTENT_999,
    undefined,
  );

  // Rejects invalid schemaVersion
  const badVersion = structuredClone(exported);
  badVersion.schemaVersion = 999;
  assert.equal(
    validateAndPrepareImport(JSON.stringify(badVersion), current).ok,
    false,
  );

  // Rejects invalid config keys & mismatched (major, placement) pairs
  const badCfgKey = structuredClone(exported);
  badCfgKey.appState.configs["EEE+ENG101_MAT110"] = { done: {}, text: {}, waived: {} };
  assert.equal(
    validateAndPrepareImport(JSON.stringify(badCfgKey), current).ok,
    false,
  );

  const badCseStandardKey = structuredClone(exported);
  badCseStandardKey.appState.configs["CSE+STANDARD"] = { done: {}, text: {}, waived: {} };
  assert.equal(
    validateAndPrepareImport(JSON.stringify(badCseStandardKey), current).ok,
    false,
  );

  const badProfilePair = structuredClone(exported);
  badProfilePair.appState.major = "CSE";
  badProfilePair.appState.placement = "STANDARD";
  assert.equal(
    validateAndPrepareImport(JSON.stringify(badProfilePair), current).ok,
    false,
  );

  const badEeeProfilePair = structuredClone(exported);
  badEeeProfilePair.appState.major = "EEE";
  badEeeProfilePair.appState.placement = "ENG101_MAT110";
  assert.equal(
    validateAndPrepareImport(JSON.stringify(badEeeProfilePair), current).ok,
    false,
  );

  // Rejects non-boolean in done bucket
  const badDoneVal = structuredClone(exported);
  badDoneVal.appState.configs["CS+ENG101_MAT110"].done.CSE110 = "yes";
  assert.equal(
    validateAndPrepareImport(JSON.stringify(badDoneVal), current).ok,
    false,
  );

  // Rejects non-string in text bucket
  const badTextVal = structuredClone(exported);
  badTextVal.appState.configs["CS+ENG101_MAT110"].text.ELEC_1 = 42;
  assert.equal(
    validateAndPrepareImport(JSON.stringify(badTextVal), current).ok,
    false,
  );

  // Rejects unsafe prototype pollution keys
  const protoPayload = '{"schemaVersion":3,"exportedAt":"2026-01-01T00:00:00.000Z","appState":{"__proto__":{"polluted":true},"configs":{}}}';
  assert.equal(validateAndPrepareImport(protoPayload, current).ok, false);

  // Accepts valid BSEEE V3 EEE+STANDARD profile round-trip
  const eeeState = createInitialAppState();
  eeeState.onboardingCompleted = true;
  eeeState.major = "EEE";
  eeeState.placement = "STANDARD";
  const eeeCfg = getConfigState(eeeState, "EEE", "STANDARD");
  eeeCfg.done.EEE101 = true;
  eeeCfg.done.EEE499P = true;
  eeeCfg.text.GENED_4 = "HUM101";
  eeeCfg.text.ELEC_1 = "EEE411";
  const eeeExport = buildExportPayload(eeeState);
  const eeeImportRes = validateAndPrepareImport(JSON.stringify(eeeExport), current);
  assert.equal(eeeImportRes.ok, true);
  assert.equal(eeeImportRes.warnings.length, 0);
  assert.equal(eeeImportRes.appState.major, "EEE");
  assert.equal(eeeImportRes.appState.placement, "STANDARD");
  assert.equal(eeeImportRes.appState.configs["EEE+STANDARD"].done.EEE101, true);
  assert.equal(eeeImportRes.appState.configs["EEE+STANDARD"].done.EEE499P, true);
  assert.equal(eeeImportRes.appState.configs["EEE+STANDARD"].text.GENED_4, "HUM101");
  assert.equal(eeeImportRes.appState.configs["EEE+STANDARD"].text.ELEC_1, "EEE411");
  assert.equal(eeeImportRes.appState.configs["EEE+STANDARD"].electiveGroups, undefined);

  // Importing a v4 backup with old EEE progress succeeds cleanly with warning and resets EEE
  const v4Backup = {
    schemaVersion: 4,
    exportedAt: "2026-01-01T00:00:00.000Z",
    appState: {
      schemaVersion: 4,
      onboardingCompleted: true,
      major: "EEE",
      placement: "STANDARD",
      configs: {
        "EEE+STANDARD": {
          done: { EEE201: true, EEE401: true },
          text: { COMA_1: "ECO101" },
          waived: {},
          electiveGroups: { ELEC_1: "Power" },
        },
      },
    },
  };
  const v4Res = validateAndPrepareImport(JSON.stringify(v4Backup), current);
  assert.equal(v4Res.ok, true);
  assert.equal(v4Res.appState.schemaVersion, 5);
  assert.equal(v4Res.appState.configs["EEE+STANDARD"], undefined);
  assert.ok(v4Res.warnings.some((w) => w.includes("BSEEE V3")));

  // Importing a v5 payload with stale electiveGroups or removed old EEE IDs ignores/drops them with warnings
  const staleV5 = structuredClone(eeeExport);
  staleV5.appState.configs["EEE+STANDARD"].electiveGroups = { ELEC_1: "Power" };
  staleV5.appState.configs["EEE+STANDARD"].done.COMA_1 = true;
  staleV5.appState.configs["EEE+STANDARD"].done.EEE401 = true;
  const staleV5Res = validateAndPrepareImport(JSON.stringify(staleV5), current);
  assert.equal(staleV5Res.ok, true);
  assert.equal(staleV5Res.appState.configs["EEE+STANDARD"].electiveGroups, undefined);
  assert.equal(staleV5Res.appState.configs["EEE+STANDARD"].done.COMA_1, undefined);
  assert.equal(staleV5Res.appState.configs["EEE+STANDARD"].done.EEE401, undefined);
  assert.ok(staleV5Res.warnings.length >= 3);
});
