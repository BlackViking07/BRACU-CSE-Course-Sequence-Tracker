import test from "node:test";
import assert from "node:assert/strict";

import {
  APP_STORAGE_KEY,
  CURRENT_SCHEMA_VERSION,
  LEGACY_STORAGE_KEY,
  buildExportPayload,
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
  assert.equal(upgraded.state.schemaVersion, 3);
  const cfg = upgraded.state.configs["CS+ENG102_MAT110"];
  assert.equal(cfg.done.CSE110, true);
  assert.equal(cfg.done.ENG102, true);
  assert.equal(cfg.text.ELEC_1, "CSE425");
  assert.equal(cfg.plan.semesters.length, 3);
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

  // Rejects invalid config key
  const badCfgKey = structuredClone(exported);
  badCfgKey.appState.configs["EEE+ENG091_MAT092"] = { done: {}, text: {}, waived: {} };
  assert.equal(
    validateAndPrepareImport(JSON.stringify(badCfgKey), current).ok,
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
});
