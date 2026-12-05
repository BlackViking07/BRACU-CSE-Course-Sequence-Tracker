import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { getAllConfigPairs } from "../src/data/constants.js";
import { getCourseSequence } from "../src/data/sequenceService.js";
import { computeCompletedCreditSummary } from "../src/ui/courseHelpers.js";
import { createInitialAppState, getConfigState } from "../src/ui/storage.js";
import { renderRoadmapView } from "../src/ui/views/roadmapView.js";
import { renderPlannerView } from "../src/ui/views/plannerView.js";
import { renderProgressView } from "../src/ui/views/progressView.js";
import { renderSettingsView } from "../src/ui/views/settingsView.js";
import { renderOnboardingView } from "../src/ui/views/onboardingView.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function readWorkspaceFile(relPath) {
  return fs.readFileSync(path.join(rootDir, relPath), "utf8");
}

test("index.html works offline with zero external font CDN dependencies and complete SEO/a11y metadata", () => {
  const html = readWorkspaceFile("index.html");
  const faviconSvg = readWorkspaceFile("public/favicon.svg");

  assert.equal(html.includes("fonts.googleapis.com"), false);
  assert.equal(html.includes("fonts.gstatic.com"), false);

  assert.match(html, /<title>.*BRACU.*Course Sequence Tracker.*<\/title>/i);
  assert.match(html, /<meta\s+[^>]*name="description"/i);
  assert.match(html, /<link\s+[^>]*rel="icon"[^>]*href="\/favicon\.svg"/i);
  assert.match(html, /<meta\s+[^>]*name="theme-color"/i);
  assert.match(html, /<meta\s+[^>]*property="og:title"/i);
  assert.match(html, /<meta\s+[^>]*property="og:description"/i);
  assert.match(html, /id="appToast"[^>]*aria-live="polite"/i);
  assert.match(html, /href="#mainViewport"/i);
  assert.ok(faviconSvg.includes("<svg"));
});

test("index.html footer keeps single static <footer> with accessible structure, touch targets, and offline compliance", () => {
  const html = readWorkspaceFile("index.html");

  const footerOpenTags = html.match(/<footer\b/gi) || [];
  const footerCloseTags = html.match(/<\/footer>/gi) || [];
  assert.equal(footerOpenTags.length, 1);
  assert.equal(footerCloseTags.length, 1);

  const mainEndIdx = html.indexOf("</main>");
  const footerStartIdx = html.indexOf("<footer");
  assert.ok(mainEndIdx !== -1 && footerStartIdx > mainEndIdx);

  const footerHtml = html.slice(footerStartIdx, html.indexOf("</footer>") + "</footer>".length);
  assert.match(footerHtml, /max-w-\[1440px\] mx-auto px-4 sm:px-6/);
  assert.match(footerHtml, /<h2[^>]*>\s*Programs\s*<\/h2>/);
  assert.match(footerHtml, /<h2[^>]*>\s*Your data\s*<\/h2>/);
  assert.match(footerHtml, /<ul[^>]*>[\s\S]*CS[\s\S]*CSE[\s\S]*EEE[\s\S]*<\/ul>/);
  assert.match(footerHtml, /Unofficial student tool\./);
  assert.match(footerHtml, /id="footerYear">2026<\/span>\s*BRACU Course Sequence Tracker/);
  assert.equal(/Built by/i.test(footerHtml), false);
  assert.match(html, /new Date\(\)\.getFullYear\(\)/);
  assert.match(
    footerHtml,
    /href="https:\/\/github\.com\/BlackViking07\/BRACU-CSE-Course-Sequence-Tracker"/,
  );
  assert.match(footerHtml, /target="_blank"/);
  assert.match(footerHtml, /rel="noopener noreferrer"/);
  assert.match(footerHtml, /min-h-\[44px\]/);
  assert.match(footerHtml, /\(opens in a new tab\)/);
  assert.equal(footerHtml.includes("slate-500"), false);
});

test("main.css enforces offline font stacks, visible focus rings, pinch-zoom touch-action, and prefers-reduced-motion", () => {
  const css = readWorkspaceFile("src/styles/main.css");

  assert.equal(css.includes("fonts.googleapis.com"), false);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /#roadmapViewport[\s\S]*touch-action:\s*pan-x pan-y pinch-zoom/);
});

test("roadmapLines.js differentiates hard vs soft prerequisite connectors via solid vs dashed strokes", () => {
  const linesJs = readWorkspaceFile("src/ui/roadmapLines.js");
  assert.match(linesJs, /stroke-dasharray/);
  assert.match(linesJs, /"6,4"/);
});

test("rendered views include >= 44px touch targets, non-color-only legend, zoom controls, and zero low-contrast slate-500 SVG fills", () => {
  const appState = createInitialAppState();
  appState.onboardingCompleted = true;

  for (const { major, placementCombination: placement } of getAllConfigPairs()) {
      const sequence = getCourseSequence(major, placement);
      const configState = getConfigState(appState, major, placement);

      const roadmapHtml = renderRoadmapView({
        appState,
        sequence,
        configState,
        uiState: {
          selectedCourseId: null,
          hoveredCourseId: null,
          searchQuery: "",
          stateFilter: "all",
          showAllLines: false,
          showAllRecommended: false,
          roadmapZoom: 1,
        },
      });
      assert.match(roadmapHtml, /data-action="roadmap-zoom-out"/);
      assert.match(roadmapHtml, /data-action="roadmap-zoom-reset"/);
      assert.match(roadmapHtml, /data-action="roadmap-zoom-in"/);
      if (sequence.hasPrerequisites) {
        assert.match(roadmapHtml, /HP \(Solid\)/);
        assert.match(roadmapHtml, /SP \(Dashed\)/);
      } else {
        assert.equal(roadmapHtml.includes("HP (Solid)"), false);
        assert.equal(roadmapHtml.includes("SP (Dashed)"), false);
        assert.match(roadmapHtml, /data-v3-prereq-notice="true"/);
      }
      assert.match(roadmapHtml, /min-w-\[44px\] min-h-\[44px\]/);

      const progressHtml = renderProgressView({
        sequence,
        configState,
        progressUi: { nextFilter: "all", chainFilter: "all" },
      });
      assert.equal(progressHtml.includes("dark:fill-slate-500"), false);
      assert.match(progressHtml, /min-h-\[44px\]/);
  }

  const cseSeq = getCourseSequence("CSE", "ENG101_MAT110");
  const cseCfg = getConfigState(appState, "CSE", "ENG101_MAT110");

  const plannerHtml = renderPlannerView({
    sequence: cseSeq,
    configState: cseCfg,
    plannerUi: { targetSemIndex: 0, searchQuery: "", filter: "all_remaining" },
  });
  assert.match(plannerHtml, /min-h-\[44px\]/);

  const settingsHtml = renderSettingsView({
    appState,
    sequence: cseSeq,
    configState: cseCfg,
  });
  assert.match(settingsHtml, /min-h-\[44px\]/);

  const onboardingHtml = renderOnboardingView({
    onboardingState: {
      step: 1,
      draftMajor: "CSE",
      draftPlacement: "ENG101_MAT110",
      draftName: "",
    },
    theme: "light",
    canCancel: true,
  });
  assert.match(onboardingHtml, /min-w-\[44px\] min-h-\[44px\]/);
});

test("roadmap summary completed credits accurately reflects completed verified courses without fabricating unverified credits", () => {
  const appState = createInitialAppState();
  const seq = getCourseSequence("CSE", "ENG101_MAT110");
  const cfg = getConfigState(appState, "CSE", "ENG101_MAT110");

  const emptySummary = computeCompletedCreditSummary(seq, cfg);
  assert.equal(emptySummary.completedCourseCount, 0);
  assert.equal(emptySummary.verifiedCredits, 0);
  assert.equal(emptySummary.compactLabel, "0 Credits Completed");

  const initialHtml = renderRoadmapView({
    appState,
    sequence: seq,
    configState: cfg,
    uiState: {
      selectedCourseId: null,
      hoveredCourseId: null,
      searchQuery: "",
      stateFilter: "all",
      showAllLines: false,
      showAllRecommended: false,
      roadmapZoom: 1,
    },
  });
  assert.equal(initialHtml.includes("0 Credits Completed"), false);

  // Only verified CSE400 completed
  cfg.done.CSE400 = true;
  const thesisOnly = computeCompletedCreditSummary(seq, cfg);
  assert.equal(thesisOnly.completedCourseCount, 1);
  assert.equal(thesisOnly.verifiedCredits, 4);
  assert.equal(thesisOnly.unverifiedCourseCount, 0);
  assert.equal(thesisOnly.compactLabel, "4 Credits Completed");

  // Completing an unverified course flags it transparently rather than guessing 3 credits
  cfg.done.CSE110 = true;
  const mixedSummary = computeCompletedCreditSummary(seq, cfg);
  assert.equal(mixedSummary.completedCourseCount, 2);
  assert.equal(mixedSummary.verifiedCredits, 4);
  assert.equal(mixedSummary.unverifiedCourseCount, 1);
  assert.equal(
    mixedSummary.compactLabel,
    "4 Verified Credits Completed (1 unverified)",
  );
});

