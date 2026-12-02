import test from "node:test";
import assert from "node:assert/strict";

import { getCourseSequence } from "../src/data/sequenceService.js";
import {
  createInitialAppState,
  getConfigState,
  getSavedPlacementForMajor,
  rememberPlacement,
} from "../src/ui/storage.js";
import {
  computeSequenceMetrics,
  formatCreditsLabel,
  matchesSearchQuery,
  toggleCourseCompletion,
} from "../src/ui/courseHelpers.js";
import { computeProgressAnalytics } from "../src/ui/analyticsHelpers.js";
import { renderOnboardingView } from "../src/ui/views/onboardingView.js";
import { renderRoadmapView } from "../src/ui/views/roadmapView.js";
import { renderSettingsView } from "../src/ui/views/settingsView.js";
import { renderProgressView } from "../src/ui/views/progressView.js";
import { renderPlannerView } from "../src/ui/views/plannerView.js";
import { renderDashboardView } from "../src/ui/views/dashboardView.js";
import { renderSequenceView } from "../src/ui/views/sequenceView.js";

test("onboarding skips placement step for EEE while keeping student name field and preserving CS/CSE 2-step flow", () => {
  const eeeStep1Html = renderOnboardingView({
    onboardingState: {
      step: 1,
      draftMajor: "EEE",
      draftPlacement: "STANDARD",
      draftName: "Nadia",
    },
    theme: "light",
    canCancel: false,
  });

  assert.match(eeeStep1Html, /data-major="CS"/);
  assert.match(eeeStep1Html, /data-major="CSE"/);
  assert.match(eeeStep1Html, /data-major="EEE"/);
  assert.match(eeeStep1Html, /Step 1 of 1/);
  assert.equal(eeeStep1Html.includes("2. Placement"), false);
  assert.match(eeeStep1Html, /id="onboardingNameInput"/);
  assert.match(eeeStep1Html, /Start Course Roadmap/);
  assert.equal(eeeStep1Html.includes("Continue to Placement"), false);

  const cseStep1Html = renderOnboardingView({
    onboardingState: {
      step: 1,
      draftMajor: "CSE",
      draftPlacement: "ENG101_MAT110",
      draftName: "",
    },
    theme: "light",
    canCancel: false,
  });

  assert.match(cseStep1Html, /Step 1 of 2/);
  assert.match(cseStep1Html, /2\. Placement/);
  assert.match(cseStep1Html, /Continue to Placement/);

  const cseStep2Html = renderOnboardingView({
    onboardingState: {
      step: 2,
      draftMajor: "CSE",
      draftPlacement: "ENG101_MAT110",
      draftName: "",
    },
    theme: "light",
    canCancel: false,
  });
  assert.match(cseStep2Html, /Step 2 of 2/);
  assert.match(cseStep2Html, /ENG101 \+ MAT110/);
  assert.match(cseStep2Html, /id="onboardingNameInput"/);
});

test("EEE BSEEE V3 views hide placement/waiver/Non-credit/COMA/electiveGroup UI and show V3 notice + Sem 3 RS", () => {
  const appState = createInitialAppState();
  appState.onboardingCompleted = true;
  appState.major = "EEE";
  appState.placement = "STANDARD";

  const sequence = getCourseSequence("EEE", "STANDARD");
  const configState = getConfigState(appState, "EEE", "STANDARD");

  assert.equal(formatCreditsLabel(sequence.courseMap.EEE499P), "Credits unspecified");
  assert.equal(formatCreditsLabel(sequence.courseMap.ELEC_1), "Credits unspecified");

  const roadmapHtml = renderRoadmapView({
    appState,
    sequence,
    configState,
    uiState: {
      selectedCourseId: "ELEC_1",
      hoveredCourseId: null,
      searchQuery: "",
      stateFilter: "all",
      showAllLines: false,
      showAllRecommended: false,
      roadmapZoom: 1,
    },
  });

  const settingsHtml = renderSettingsView({ appState, sequence, configState });
  const progressHtml = renderProgressView({
    sequence,
    configState,
    progressUi: { nextFilter: "all", chainFilter: "all" },
  });
  const plannerHtml = renderPlannerView({
    sequence,
    configState,
    plannerUi: { targetSemIndex: 0, searchQuery: "", filter: "all_remaining" },
  });
  const dashboardHtml = renderDashboardView({ appState, sequence, configState });
  const sequenceHtml = renderSequenceView({
    appState,
    sequence,
    configState,
    uiState: {
      searchQuery: "",
      categoryFilter: "all",
      stateFilter: "all",
      selectedCourseId: "ELEC_1",
    },
  });

  // Major switchers must include all 3 majors
  for (const html of [roadmapHtml, settingsHtml, dashboardHtml, sequenceHtml]) {
    assert.match(html, /data-action="set-major"[^>]*data-major="CS"/);
    assert.match(html, /data-action="set-major"[^>]*data-major="CSE"/);
    assert.match(html, /data-action="set-major"[^>]*data-major="EEE"/);
  }

  // Dashboard major labels driven from program meta
  assert.match(dashboardHtml, /CS \(11 Semesters\)/);
  assert.match(dashboardHtml, /CSE \(12 Semesters\)/);
  assert.match(dashboardHtml, /EEE \(12 Semesters\)/);
  assert.match(dashboardHtml, /Department of Electrical and Electronic Engineering/);

  // EEE V3 Roadmap & Sequence show V3 prerequisite notice, hide HP/SP legend and Show All Lines, and render Sem 3 RS
  assert.match(
    roadmapHtml,
    /The BSEEE V3 sheet does not list prerequisites, so none are enforced for EEE\./,
  );
  assert.match(
    plannerHtml,
    /The BSEEE V3 sheet does not list prerequisites, so none are enforced for EEE\./,
  );
  assert.match(roadmapHtml, /Residential Semester/);
  assert.match(roadmapHtml, /Thesis \/ Project/);
  assert.equal(roadmapHtml.includes("HP (Solid)"), false);
  assert.equal(roadmapHtml.includes("SP (Dashed)"), false);
  assert.equal(roadmapHtml.includes("Show All Lines"), false);
  assert.equal(sequenceHtml.includes('value="coma"'), false);
  assert.equal(sequenceHtml.includes('value="gened-nc"'), false);

  // None of the EEE views should expose placement UI, ENG091/MAT092, Non-credit, CSE400/Pre-Thesis, COMA, electiveGroups, or Any semester
  for (const html of [
    roadmapHtml,
    settingsHtml,
    progressHtml,
    plannerHtml,
    dashboardHtml,
    sequenceHtml,
  ]) {
    assert.equal(html.includes("roadmapPlacementSelect"), false);
    assert.equal(html.includes("seqPlacementSelect"), false);
    assert.equal(html.includes("Standard schedule"), false);
    assert.equal(html.includes("Placement Combination"), false);
    assert.equal(html.includes("ENG091"), false);
    assert.equal(html.includes("MAT092"), false);
    assert.equal(html.includes("Non-credit"), false);
    assert.equal(html.includes("CSE400"), false);
    assert.equal(html.includes("Pre-Thesis"), false);
    assert.equal(html.includes("COMA"), false);
    assert.equal(html.includes("data-elective-group-chip"), false);
    assert.equal(html.includes("select-elective-group"), false);
    assert.equal(html.includes("Any semester"), false);
  }
});

test("CS -> EEE -> CS switching remembers CS placement, isolates progress, and prompts placement only when CS/CSE has none saved", () => {
  const state = createInitialAppState();
  state.onboardingCompleted = true;
  state.major = "CS";
  state.placement = "ENG102_MAT110";
  rememberPlacement(state, "CS", "ENG102_MAT110");
  getConfigState(state, "CS", "ENG102_MAT110").done.CSE110 = true;

  // Switch CS -> EEE
  rememberPlacement(state, state.major, state.placement);
  state.major = "EEE";
  state.placement = "STANDARD";
  rememberPlacement(state, "EEE", "STANDARD");
  getConfigState(state, "EEE", "STANDARD").done.EEE101 = true;

  // Switch EEE -> CS reuses saved CS placement and retains both configs separately
  const savedCsPlacement = getSavedPlacementForMajor(state, "CS");
  assert.equal(savedCsPlacement, "ENG102_MAT110");
  assert.equal(state.configs["CS+ENG102_MAT110"].done.CSE110, true);
  assert.equal(state.configs["CS+ENG102_MAT110"].done.EEE101, undefined);
  assert.equal(state.configs["EEE+STANDARD"].done.EEE101, true);
  assert.equal(state.configs["EEE+STANDARD"].done.CSE110, undefined);

  // Fresh EEE user switching to CSE has no saved CSE placement -> returns null so UI opens placement picker
  const freshEee = createInitialAppState();
  freshEee.onboardingCompleted = true;
  freshEee.major = "EEE";
  freshEee.placement = "STANDARD";
  rememberPlacement(freshEee, "EEE", "STANDARD");
  assert.equal(getSavedPlacementForMajor(freshEee, "CSE"), null);
  assert.equal(getSavedPlacementForMajor(freshEee, "CS"), null);

  // Migrated user with existing CSE progress in configs (even without lastPlacements) recovers that placement
  getConfigState(freshEee, "CSE", "ENG101_MAT110").done.MAT110 = true;
  assert.equal(getSavedPlacementForMajor(freshEee, "CSE"), "ENG101_MAT110");
});

test("EEE BSEEE V3 tracks all 46 courses with 0% initial completion and transparent unverified credit counts", () => {
  const appState = createInitialAppState();
  appState.onboardingCompleted = true;
  appState.major = "EEE";
  appState.placement = "STANDARD";

  const sequence = getCourseSequence("EEE", "STANDARD");
  const configState = getConfigState(appState, "EEE", "STANDARD");

  const initialMetrics = computeSequenceMetrics(sequence, configState);
  assert.equal(initialMetrics.totalTrackable, 46);
  assert.equal(initialMetrics.completedCount, 0);
  assert.equal(initialMetrics.remainingCount, 46);
  assert.equal(initialMetrics.pct, 0);

  const analytics = computeProgressAnalytics(sequence, configState);
  assert.equal(analytics.overall.totalTrackable, 46);
  assert.equal(analytics.overall.completedCount, 0);
  assert.equal(analytics.overall.overallCredits.verifiedCredits, 0);
  assert.equal(analytics.overall.overallCredits.unverifiedCourseCount, 46);

  // Completing EEE101 updates completion counts and preserves search by custom text
  assert.equal(toggleCourseCompletion("EEE101", true, sequence, configState).ok, true);
  const afterOne = computeProgressAnalytics(sequence, configState);
  assert.equal(afterOne.overall.completedCount, 1);
  assert.equal(afterOne.overall.remainingCount, 45);
  assert.equal(afterOne.overall.completedCredits.verifiedCredits, 0);
  assert.equal(afterOne.overall.completedCredits.unverifiedCourseCount, 1);

  configState.text.GENED_4 = "HUM101";
  configState.text.ELEC_1 = "EEE411";
  assert.equal(matchesSearchQuery(sequence.courseMap.GENED_4, "HUM101", configState), true);
  assert.equal(matchesSearchQuery(sequence.courseMap.ELEC_1, "EEE411", configState), true);
  assert.equal(matchesSearchQuery(sequence.courseMap.PHY111, "PHY111IL", configState), true);
});

