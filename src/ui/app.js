import {
  PLACEMENT_COMBINATIONS,
  PLACEMENT_LABELS,
  getPlacementsForMajor,
  isValidMajorPlacementPair,
  majorUsesPlacementChoice,
  normalizeMajor,
  normalizePlacementCombination,
} from "../data/constants.js";
import { getCourseSequence } from "../data/sequenceService.js";
import { icon } from "./icons.js";
import {
  getCourseDisplayCode,
  toggleCourseCompletion,
} from "./courseHelpers.js";
import { drawRoadmapConnectors } from "./roadmapLines.js";
import { createNotificationManager } from "./notifications.js";
import {
  CURRENT_SCHEMA_VERSION,
  MAX_IMPORT_BYTES,
  buildExportPayload,
  consumePendingMigrationNotice,
  getConfigState,
  getSavedPlacementForMajor,
  hasValidProfile,
  loadAppState,
  rememberPlacement,
  resetConfigState,
  saveAppState,
  validateAndPrepareImport,
} from "./storage.js";
import { renderOnboardingView } from "./views/onboardingView.js";
import { renderProgressView } from "./views/progressView.js";
import {
  renderCourseDetailsPanel,
  renderRoadmapView,
  syncRoadmapFocusDOM,
} from "./views/roadmapView.js";
import { renderSettingsView } from "./views/settingsView.js";
import { renderPlannerView } from "./views/plannerView.js";
import {
  addCourseToPlan,
  addPlannedSemester,
  ensurePlanState,
  moveCourseInPlan,
  reconcilePlanWithPrerequisites,
  removeCourseFromPlan,
  removePlannedSemester,
} from "./plannerHelpers.js";
import { createDefaultPlanState } from "./storage.js";

const NAV_ITEMS = [
  { id: "roadmap", label: "Course Roadmap", icon: "sequence" },
  { id: "planner", label: "Planner", icon: "calendar" },
  { id: "progress", label: "Progress Audit", icon: "progress" },
  { id: "settings", label: "Profile & Settings", icon: "settings" },
];

const appState = loadAppState();

const uiState = {
  activeView: "roadmap",
  selectedCourseId: null,
  hoveredCourseId: null,
  detailModalOpen: false,
  mobileMenuOpen: false,
  searchQuery: "",
  stateFilter: "all",
  showAllLines: false,
  showAllRecommended: false,
  roadmapZoom: 1,
  resetDialogOpen: false,
  importPreview: null,
  lastFocusedElement: null,
  planner: {
    targetSemIndex: 0,
    searchQuery: "",
    filter: "all_remaining",
  },
  progress: {
    nextFilter: "all",
    chainFilter: "all",
  },
  onboarding: {
    active: !hasValidProfile(appState),
    step: 1,
    draftMajor: appState.major,
    draftPlacement: appState.placement,
    draftName: appState.studentName || "",
    isPlacementPickerOnly: false,
    returnToView: null,
  },
};

function getScrollBehavior() {
  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  ) {
    return "auto";
  }
  return "smooth";
}

let notificationManager = null;
function getNotificationManager() {
  if (!notificationManager) {
    notificationManager = createNotificationManager({
      containerEl:
        typeof document !== "undefined"
          ? document.getElementById("appToast")
          : null,
    });
  }
  return notificationManager;
}

function showToast(message, tone = "info") {
  getNotificationManager().notify(message, tone);
}

function applyTheme() {
  const root = document.documentElement;
  const isDark = appState.theme === "dark";
  if (isDark) {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]:not([media])');
  if (metaTheme) {
    metaTheme.setAttribute("content", isDark ? "#0B1220" : "#F5F7FB");
  }
}

function getActiveSequence() {
  return getCourseSequence(appState.major, appState.placement);
}

function getActiveConfigState() {
  return getConfigState(appState, appState.major, appState.placement);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHeader(sequence) {
  const headerEl = document.getElementById("appHeader");
  if (!headerEl) return;

  const profileLabel = appState.studentName.trim()
    ? escapeHtml(appState.studentName.trim())
    : "Student Profile";
  const isDark = appState.theme === "dark";

  const desktopNavHtml = NAV_ITEMS.map((item) => {
    const active = uiState.activeView === item.id;
    return `
      <button type="button" data-action="navigate" data-view="${item.id}"
        aria-current="${active ? "page" : "false"}"
        class="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          active
            ? "bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] shadow-[0_1px_2px_rgba(37,99,235,0.08)] dark:bg-[#1E293B] dark:text-[#60A5FA] dark:border-[#334155] font-semibold"
            : "text-[#64748B] border border-transparent hover:text-[#172B4D] hover:bg-[#F5F7FB] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] dark:hover:bg-[#1E293B]/60"
        }">
        ${icon(item.icon, "w-4 h-4")}
        <span>${item.label}</span>
      </button>
    `;
  }).join("");

  const mobileNavHtml = NAV_ITEMS.map((item) => {
    const active = uiState.activeView === item.id;
    return `
      <button type="button" data-action="navigate" data-view="${item.id}"
        aria-current="${active ? "page" : "false"}"
        class="min-h-[44px] w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[15px] font-medium rounded-lg transition-colors cursor-pointer ${
          active
            ? "bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] dark:bg-[#1E293B] dark:text-[#60A5FA] dark:border-[#334155] font-semibold"
            : "text-[#172B4D] hover:bg-[#F5F7FB] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]/70"
        }">
        ${icon(item.icon, "w-4 h-4")}
        <span>${item.label}</span>
      </button>
    `;
  }).join("");

  const headerTrackText = majorUsesPlacementChoice(sequence.major)
    ? `${sequence.major} (${PLACEMENT_LABELS[sequence.placementCombination]})`
    : sequence.major;
  const mobileTrackText = majorUsesPlacementChoice(sequence.major)
    ? `${sequence.major} · ${sequence.label}`
    : sequence.major;

  headerEl.innerHTML = `
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <button type="button" data-action="navigate" data-view="roadmap"
        class="min-h-[44px] flex items-center gap-2.5 text-left min-w-0 cursor-pointer shrink-0 group">
        <span class="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white shadow-[0_2px_6px_rgba(37,99,235,0.28)] inline-flex items-center justify-center shrink-0 transition-transform group-hover:scale-[1.03]">
          ${icon("graduation", "w-4 h-4")}
        </span>
        <span class="font-heading font-bold text-base sm:text-[17px] tracking-tight text-[#172B4D] dark:text-[#F1F5F9] whitespace-nowrap">
          BRACU Course Roadmap
        </span>
        <span class="hidden sm:inline-block font-mono text-[11px] font-semibold tracking-wide text-[#4F46E5] dark:text-[#818CF8] pl-2.5 border-l border-[#E2E8F0] dark:border-[#334155] whitespace-nowrap">
          ${escapeHtml(sequence.major)}
        </span>
      </button>

      <nav aria-label="Primary Navigation" class="hidden md:flex items-center gap-1.5">
        ${desktopNavHtml}
      </nav>

      <div class="flex items-center gap-2 shrink-0">
        <button type="button" data-action="navigate" data-view="settings"
          title="Profile and academic settings"
          class="hidden lg:inline-flex min-h-[44px] items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F5F7FB] text-[13px] font-medium text-[#172B4D] hover:border-[#2563EB] hover:bg-white dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:hover:border-[#60A5FA] whitespace-nowrap cursor-pointer transition-all">
          ${icon("user", "w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]")}
          <span>${profileLabel}</span>
          <span class="text-[#CBD5E1] dark:text-[#475569]">·</span>
          <span class="font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">${escapeHtml(headerTrackText)}</span>
        </button>

        <button type="button" data-action="toggle-theme"
          aria-label="${isDark ? "Switch to light mode" : "Switch to dark mode"}"
          title="${isDark ? "Switch to light mode" : "Switch to dark mode"}"
          class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg border border-[#E2E8F0] bg-[#F5F7FB] text-[#172B4D] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-all cursor-pointer shrink-0">
          ${icon(isDark ? "sun" : "moon", "w-4 h-4")}
          <span class="hidden xl:inline text-xs font-semibold">${isDark ? "Light" : "Dark"}</span>
        </button>

        <button type="button" data-action="toggle-mobile-menu"
          aria-expanded="${uiState.mobileMenuOpen ? "true" : "false"}"
          aria-label="Toggle navigation menu"
          class="md:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F5F7FB] text-[#172B4D] hover:border-[#2563EB] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F1F5F9] transition-colors cursor-pointer shrink-0">
          ${icon(uiState.mobileMenuOpen ? "close" : "menu", "w-4 h-4")}
        </button>
      </div>
    </div>

    ${
      uiState.mobileMenuOpen
        ? `<div class="md:hidden border-t border-[#E2E8F0] bg-white dark:border-[#334155] dark:bg-[#111C2E] px-4 py-3 space-y-1.5 shadow-lg">
            ${mobileNavHtml}
            <div class="pt-2.5 mt-2 border-t border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between text-[13px] text-[#64748B] dark:text-[#94A3B8] px-1">
              <span>${profileLabel}</span>
              <span class="font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">${escapeHtml(mobileTrackText)}</span>
            </div>
           </div>`
        : ""
    }
  `;
}

function renderDetailModal(sequence, configState) {
  const modalEl = document.getElementById("courseDetailModal");
  if (!modalEl) return;

  const selectedCourse = uiState.selectedCourseId
    ? sequence.courseMap[uiState.selectedCourseId]
    : null;

  if (!uiState.detailModalOpen || !selectedCourse) {
    modalEl.classList.add("hidden");
    modalEl.innerHTML = "";
    return;
  }

  modalEl.classList.remove("hidden");
  modalEl.innerHTML = `
    <div data-action="close-detail-modal" class="fixed inset-0 bg-[#0B1220]/65 backdrop-blur-[2px]"></div>
    <div role="dialog" aria-modal="true" aria-label="Course details for ${escapeHtml(selectedCourse.code)}"
      class="relative z-10 w-full max-w-md max-h-[88vh] overflow-y-auto bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#334155] rounded-xl shadow-[var(--shadow-modal)]">
      ${renderCourseDetailsPanel({
        course: selectedCourse,
        sequence,
        configState,
        isModal: true,
      })}
    </div>
  `;
}

function renderConfirmModal(sequence, configState) {
  const modalEl = document.getElementById("confirmModal");
  if (!modalEl) return;

  if (!uiState.resetDialogOpen) {
    modalEl.classList.add("hidden");
    modalEl.innerHTML = "";
    return;
  }

  const completedCount = Object.values(configState?.done || {}).filter(
    (v) => v === true,
  ).length;
  const waivedCount = Object.values(configState?.waived || {}).filter(
    (v) => v === true,
  ).length;

  const resetTrackText = majorUsesPlacementChoice(sequence.major)
    ? `${sequence.major} · ${sequence.label}`
    : sequence.major;

  modalEl.classList.remove("hidden");
  modalEl.innerHTML = `
    <div data-action="close-reset-dialog" class="fixed inset-0 bg-[#0B1220]/65 backdrop-blur-[2px]"></div>
    <div role="dialog" aria-modal="true" aria-labelledby="resetDialogTitle"
      class="relative z-10 w-full max-w-md bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#334155] rounded-xl shadow-[var(--shadow-modal)] p-5 space-y-4">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-lg bg-[#DC2626]/10 border border-[#DC2626]/30 text-[#DC2626] dark:text-[#FCA5A5] inline-flex items-center justify-center shrink-0">
          ${icon("alertTriangle", "w-5 h-5")}
        </div>
        <div class="min-w-0">
          <h2 id="resetDialogTitle" class="font-heading text-lg sm:text-xl font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
            Reset Track Progress?
          </h2>
          <p class="text-sm sm:text-[15px] text-[#334155] dark:text-[#CBD5E1] mt-1.5 leading-relaxed">
            This will clear completion data (${completedCount} completed${waivedCount > 0 ? `, ${waivedCount} waived` : ""}) and custom course codes for
            <span class="font-mono font-semibold text-[#172B4D] dark:text-[#F1F5F9]">${escapeHtml(resetTrackText)}</span>
            only.
          </p>
          <p class="text-[13px] sm:text-sm text-[#64748B] dark:text-[#94A3B8] mt-2 leading-relaxed">
            Progress saved for all other majors and tracks will remain untouched.
          </p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#334155]">
        <button type="button" data-action="close-reset-dialog"
          class="ui-btn-secondary min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg cursor-pointer">
          Cancel
        </button>
        <button type="button" data-action="confirm-reset-progress"
          class="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white transition-colors cursor-pointer">
          Clear Track Progress
        </button>
      </div>
    </div>
  `;
}

function formatTrackLabel(cfgKey) {
  const [major, placement] = String(cfgKey).split("+");
  if (!majorUsesPlacementChoice(major)) {
    return major || cfgKey;
  }
  const pLabel = PLACEMENT_LABELS[placement] || placement || "";
  return pLabel ? `${major} · ${pLabel}` : cfgKey;
}

function formatBucketCounts(counts) {
  const parts = [`${counts.doneCount} done`];
  if (counts.waivedCount > 0) parts.push(`${counts.waivedCount} waived`);
  if (counts.textCount > 0) parts.push(`${counts.textCount} custom`);
  if (counts.plannedCount > 0) parts.push(`${counts.plannedCount} planned`);
  return parts.join(", ");
}

function renderImportModal() {
  const modalEl = document.getElementById("importModal");
  if (!modalEl) return;

  const pending = uiState.importPreview;
  if (!pending) {
    modalEl.classList.add("hidden");
    modalEl.innerHTML = "";
    return;
  }

  const { fileName, sourceSchemaVersion, exportedAt, warnings, preview } = pending;
  const formattedDate = (() => {
    try {
      return new Date(exportedAt).toLocaleString();
    } catch {
      return exportedAt;
    }
  })();

  const formatProfileSummary = (major, placement, name) => {
    if (!major || !placement) return null;
    const base = majorUsesPlacementChoice(major)
      ? `${major} · ${PLACEMENT_LABELS[placement] || placement}`
      : major;
    return `${base}${name ? ` (${name})` : ""}`;
  };

  const currentProfileText =
    formatProfileSummary(
      preview.currentMajor,
      preview.currentPlacement,
      preview.currentName,
    ) || "No active profile";

  const incomingProfileText =
    formatProfileSummary(
      preview.incomingMajor,
      preview.incomingPlacement,
      preview.incomingName,
    ) || "Unconfigured profile (setup required)";

  const trackRowsHtml =
    preview.trackDiffs.length === 0
      ? `<p class="text-sm text-[#64748B] dark:text-[#94A3B8] py-2">No saved course progress in either current workspace or imported file.</p>`
      : `<div class="divide-y divide-[#E2E8F0] dark:divide-[#334155] border border-[#E2E8F0] dark:border-[#334155] rounded-lg overflow-hidden">
          ${preview.trackDiffs
            .map((row) => {
              const curText = row.hasCurrent
                ? formatBucketCounts(row.current)
                : "Empty";
              const incText = row.hasIncoming
                ? formatBucketCounts(row.incoming)
                : "Cleared (not in import)";
              const incClass = row.hasIncoming
                ? "text-[#2563EB] dark:text-[#60A5FA] font-semibold"
                : "text-[#DC2626] dark:text-[#FCA5A5] font-semibold";

              return `
                <div class="px-3.5 py-2.5 bg-[#F5F7FB] dark:bg-[#1E293B] text-xs sm:text-[13px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                  <span class="font-mono font-semibold text-[#172B4D] dark:text-[#F1F5F9]">${escapeHtml(formatTrackLabel(row.key))}</span>
                  <div class="flex flex-wrap items-center gap-2 font-mono">
                    <span class="text-[#64748B] dark:text-[#94A3B8]">${escapeHtml(curText)}</span>
                    <span class="text-[#64748B] dark:text-[#94A3B8]">→</span>
                    <span class="${incClass}">${escapeHtml(incText)}</span>
                  </div>
                </div>
              `;
            })
            .join("")}
         </div>`;

  const warningsHtml =
    warnings.length > 0
      ? `<div class="rounded-lg border border-[#D97706]/40 dark:border-[#F59E0B]/40 bg-amber-50 dark:bg-[#D97706]/15 p-3.5 space-y-1.5">
          <div class="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#B45309] dark:text-[#FBBF24]">
            ${icon("alertTriangle", "w-4 h-4 shrink-0")}
            <span>${warnings.length} validation adjustment${warnings.length === 1 ? "" : "s"} applied</span>
          </div>
          <ul class="text-xs text-[#92400E] dark:text-amber-200 space-y-0.5 list-disc pl-5 max-h-24 overflow-y-auto">
            ${warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}
          </ul>
         </div>`
      : "";

  modalEl.classList.remove("hidden");
  modalEl.innerHTML = `
    <div data-action="close-import-dialog" class="fixed inset-0 bg-[#0B1220]/65 backdrop-blur-[2px]"></div>
    <div role="dialog" aria-modal="true" aria-labelledby="importDialogTitle"
      class="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#334155] rounded-xl shadow-[var(--shadow-modal)] p-5 space-y-4">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-10 h-10 rounded-lg bg-[#2563EB]/10 dark:bg-[#60A5FA]/15 border border-[#2563EB]/25 dark:border-[#60A5FA]/35 text-[#2563EB] dark:text-[#60A5FA] inline-flex items-center justify-center shrink-0">
            ${icon("upload", "w-5 h-5")}
          </div>
          <div class="min-w-0">
            <h2 id="importDialogTitle" class="font-heading text-lg sm:text-xl font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
              Preview &amp; Confirm Import
            </h2>
            <p class="text-xs sm:text-[13px] text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate" title="${escapeHtml(fileName)}">
              ${escapeHtml(fileName)} · Schema v${sourceSchemaVersion}${sourceSchemaVersion < CURRENT_SCHEMA_VERSION ? ` → v${CURRENT_SCHEMA_VERSION}` : ""} · Exported ${escapeHtml(formattedDate)}
            </p>
          </div>
        </div>
        <button type="button" data-action="close-import-dialog" aria-label="Close import preview"
          class="ui-btn-secondary min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg cursor-pointer shrink-0">
          ${icon("close", "w-4 h-4")}
        </button>
      </div>

      <p class="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
        Applying this backup will <strong class="font-semibold text-[#172B4D] dark:text-[#F1F5F9]">replace your entire saved workspace</strong> (profile, theme, and all track progress) in this browser.
      </p>

      <div class="rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F5F7FB] dark:bg-[#1E293B] p-3.5 space-y-2 text-xs sm:text-[13px]">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <span class="text-[#64748B] dark:text-[#94A3B8]">Current Profile</span>
          <span class="font-mono text-[#172B4D] dark:text-[#CBD5E1]">${escapeHtml(currentProfileText)}</span>
        </div>
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
          <span class="text-[#64748B] dark:text-[#94A3B8]">Imported Profile</span>
          <span class="font-mono font-semibold text-[#2563EB] dark:text-[#60A5FA]">${escapeHtml(incomingProfileText)}</span>
        </div>
      </div>

      <div class="space-y-2">
        <div class="text-xs font-semibold tracking-wide text-[#64748B] dark:text-[#94A3B8]">
          Track Progress Changes (Current → Imported)
        </div>
        ${trackRowsHtml}
      </div>

      ${warningsHtml}

      <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#334155]">
        <button type="button" data-action="close-import-dialog"
          class="ui-btn-secondary min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg cursor-pointer">
          Cancel
        </button>
        <button type="button" data-action="confirm-import-progress"
          class="ui-btn-primary min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer">
          Confirm &amp; Replace Progress
        </button>
      </div>
    </div>
  `;
}

function clampRoadmapZoom(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1;
  return Math.round(Math.max(0.7, Math.min(1.45, num)) * 100) / 100;
}

function syncRoadmapZoomLayout() {
  const sizer = document.getElementById("roadmapScaleSizer");
  const canvas = document.getElementById("roadmapCanvas");
  if (!sizer || !canvas) return;

  const zoom = uiState.roadmapZoom || 1;
  canvas.style.transform = `scale(${zoom})`;

  if (Math.abs(zoom - 1) < 0.005) {
    sizer.style.width = "";
    sizer.style.height = "";
    return;
  }

  const baseW = canvas.offsetWidth;
  const baseH = canvas.offsetHeight;
  if (baseW > 0 && baseH > 0) {
    sizer.style.width = `${Math.ceil(baseW * zoom)}px`;
    sizer.style.height = `${Math.ceil(baseH * zoom)}px`;
  }
}

function applyRoadmapZoomInPlace(nextZoom) {
  const clamped = clampRoadmapZoom(nextZoom);
  uiState.roadmapZoom = clamped;

  const resetBtn = document.querySelector('[data-action="roadmap-zoom-reset"]');
  if (resetBtn) {
    resetBtn.textContent = `${Math.round(clamped * 100)}%`;
  }
  const zoomOutBtn = document.querySelector('[data-action="roadmap-zoom-out"]');
  if (zoomOutBtn) {
    zoomOutBtn.disabled = clamped <= 0.7;
  }
  const zoomInBtn = document.querySelector('[data-action="roadmap-zoom-in"]');
  if (zoomInBtn) {
    zoomInBtn.disabled = clamped >= 1.45;
  }

  syncRoadmapZoomLayout();
  redrawLinesForActiveState();
}

function getActiveModalEl() {
  for (const id of ["importModal", "confirmModal", "courseDetailModal"]) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains("hidden")) {
      return el;
    }
  }
  return null;
}

function getFocusableElements(container) {
  if (!container) return [];
  const selector = [
    "button:not([disabled])",
    "[href]",
    'input:not([disabled]):not([type="hidden"])',
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(", ");
  return Array.from(container.querySelectorAll(selector)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

function captureFocusBeforeModal() {
  const active = document.activeElement;
  if (
    active &&
    active instanceof HTMLElement &&
    !active.closest("#importModal, #confirmModal, #courseDetailModal")
  ) {
    uiState.lastFocusedElement = active;
  }
}

function focusModalInitialControl(modalId) {
  requestAnimationFrame(() => {
    const modal = document.getElementById(modalId);
    if (!modal || modal.classList.contains("hidden")) return;
    const dialog = modal.querySelector('[role="dialog"]') || modal;
    const focusables = getFocusableElements(dialog);
    if (focusables.length > 0) {
      focusables[0].focus();
    } else if (dialog instanceof HTMLElement) {
      dialog.setAttribute("tabindex", "-1");
      dialog.focus();
    }
  });
}

function restoreFocusAfterModal() {
  if (getActiveModalEl()) return;
  const prev = uiState.lastFocusedElement;
  uiState.lastFocusedElement = null;
  if (prev && prev.isConnected && typeof prev.focus === "function") {
    requestAnimationFrame(() => {
      prev.focus({ preventScroll: true });
    });
  }
}

function syncModalAccessibilityState() {
  const hasModal = Boolean(getActiveModalEl());
  const backgroundRegions = [
    document.getElementById("appHeader"),
    document.getElementById("mainViewport"),
    document.querySelector("footer"),
  ];
  backgroundRegions.forEach((el) => {
    if (!el) return;
    if (hasModal) {
      el.setAttribute("aria-hidden", "true");
      if ("inert" in el) el.inert = true;
    } else {
      el.removeAttribute("aria-hidden");
      if ("inert" in el) el.inert = false;
    }
  });
}

function redrawLinesForActiveState() {
  if (uiState.onboarding.active || !hasValidProfile(appState)) return;
  if (uiState.activeView !== "roadmap") return;
  const sequence = getActiveSequence();
  const focusCourseId = uiState.selectedCourseId || uiState.hoveredCourseId;
  requestAnimationFrame(() => {
    syncRoadmapZoomLayout();
    drawRoadmapConnectors({
      sequence,
      focusCourseId,
      showAllLines: uiState.showAllLines,
      showSoftLines: true,
    });
  });
}

function renderApp() {
  applyTheme();

  const headerEl = document.getElementById("appHeader");
  const mainEl = document.getElementById("mainViewport");
  const footerEl = document.querySelector("footer");
  const modalEl = document.getElementById("courseDetailModal");
  const confirmModalEl = document.getElementById("confirmModal");
  const importModalEl = document.getElementById("importModal");

  if (uiState.onboarding.active || !hasValidProfile(appState)) {
    uiState.onboarding.active = true;
    uiState.resetDialogOpen = false;
    uiState.importPreview = null;
    if (headerEl) headerEl.classList.add("hidden");
    if (footerEl) footerEl.classList.add("hidden");
    if (modalEl) {
      modalEl.classList.add("hidden");
      modalEl.innerHTML = "";
    }
    if (confirmModalEl) {
      confirmModalEl.classList.add("hidden");
      confirmModalEl.innerHTML = "";
    }
    if (importModalEl) {
      importModalEl.classList.add("hidden");
      importModalEl.innerHTML = "";
    }
    if (mainEl) {
      mainEl.className = "flex-1 w-full";
      mainEl.innerHTML = renderOnboardingView({
        onboardingState: uiState.onboarding,
        theme: appState.theme,
        canCancel: hasValidProfile(appState),
      });
    }
    return;
  }

  if (headerEl) headerEl.classList.remove("hidden");
  if (footerEl) footerEl.classList.remove("hidden");
  if (mainEl) {
    mainEl.className = "flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6";
  }

  const sequence = getActiveSequence();
  const configState = getActiveConfigState();

  if (
    uiState.selectedCourseId &&
    !sequence.courseMap[uiState.selectedCourseId]
  ) {
    uiState.selectedCourseId = null;
    uiState.detailModalOpen = false;
  }

  renderHeader(sequence);

  if (!mainEl) return;

  const activeEl = document.activeElement;
  const wasSearchFocused = activeEl && activeEl.id === "courseSearchInput";
  const searchSelStart = wasSearchFocused ? activeEl.selectionStart : null;
  const searchSelEnd = wasSearchFocused ? activeEl.selectionEnd : null;
  const wasPlannerSearchFocused =
    activeEl && activeEl.id === "plannerSearchInput";
  const plannerSearchStart = wasPlannerSearchFocused
    ? activeEl.selectionStart
    : null;
  const plannerSearchEnd = wasPlannerSearchFocused
    ? activeEl.selectionEnd
    : null;

  if (uiState.activeView === "roadmap") {
    mainEl.innerHTML = renderRoadmapView({
      appState,
      sequence,
      configState,
      uiState,
    });
  } else if (uiState.activeView === "planner") {
    mainEl.innerHTML = renderPlannerView({
      sequence,
      configState,
      plannerUi: uiState.planner,
    });
  } else if (uiState.activeView === "progress") {
    mainEl.innerHTML = renderProgressView({
      sequence,
      configState,
      progressUi: uiState.progress,
    });
  } else if (uiState.activeView === "settings") {
    mainEl.innerHTML = renderSettingsView({
      appState,
      sequence,
      configState,
      uiState,
    });
  }

  renderDetailModal(sequence, configState);
  renderConfirmModal(sequence, configState);
  renderImportModal();
  syncModalAccessibilityState();
  redrawLinesForActiveState();

  if (wasSearchFocused) {
    const nextSearch = document.getElementById("courseSearchInput");
    if (nextSearch) {
      nextSearch.focus();
      if (searchSelStart !== null && searchSelEnd !== null) {
        nextSearch.setSelectionRange(searchSelStart, searchSelEnd);
      }
    }
  } else if (wasPlannerSearchFocused) {
    const nextPlannerSearch = document.getElementById("plannerSearchInput");
    if (nextPlannerSearch) {
      nextPlannerSearch.focus();
      if (plannerSearchStart !== null && plannerSearchEnd !== null) {
        nextPlannerSearch.setSelectionRange(
          plannerSearchStart,
          plannerSearchEnd,
        );
      }
    }
  }
}

function flashCourses(courseIds) {
  requestAnimationFrame(() => {
    courseIds.forEach((id) => {
      const card = document.querySelector(`[data-course-card="${id}"]`);
      if (card) {
        card.classList.add("card-flash");
        setTimeout(() => card.classList.remove("card-flash"), 950);
      }
    });
  });
}

function handleToggleCourse(courseId, wantDone) {
  const sequence = getActiveSequence();
  const configState = getActiveConfigState();
  const result = toggleCourseCompletion(
    courseId,
    wantDone,
    sequence,
    configState,
  );

  if (!result.ok && result.reason === "hard_prereq_unmet") {
    const missingNames = result.missingIds
      .map((id) =>
        getCourseDisplayCode(
          sequence.courseMap[id] || { id, code: id },
          configState.text,
        ),
      )
      .join(", ");
    showToast(`Locked: complete hard prerequisite ${missingNames} first.`, "error");
    renderApp();
    flashCourses(result.missingIds);
    return;
  }

  if (result.ok && result.cascadedIds.length > 0) {
    const cascadedNames = result.cascadedIds
      .map((id) =>
        getCourseDisplayCode(
          sequence.courseMap[id] || { id, code: id },
          configState.text,
        ),
      )
      .join(", ");
    showToast(`Also unchecked dependent courses: ${cascadedNames}`, "warn");
  }

  if (result.ok) {
    const plan = ensurePlanState(configState);
    const planReconcile = reconcilePlanWithPrerequisites(
      plan,
      sequence,
      configState,
    );
    if (planReconcile.cascadedIds.length > 0) {
      const planCascadedNames = planReconcile.cascadedIds
        .map((id) =>
          getCourseDisplayCode(
            sequence.courseMap[id] || { id, code: id },
            configState.text,
          ),
        )
        .join(", ");
      showToast(
        `Removed dependent courses from Semester Planner: ${planCascadedNames}`,
        "warn",
      );
    }
  }

  saveAppState(appState);
  renderApp();
}

function selectCourse(
  courseId,
  { toggleIfSame = false, openModalOnCompact = true, scrollIntoView = false } = {},
) {
  let openedModal = false;
  if (toggleIfSame && uiState.selectedCourseId === courseId) {
    uiState.selectedCourseId = null;
    uiState.detailModalOpen = false;
  } else {
    uiState.selectedCourseId = courseId;
    uiState.hoveredCourseId = null;
    const isCompact = window.innerWidth < 1280;
    if (openModalOnCompact && isCompact) {
      captureFocusBeforeModal();
      uiState.detailModalOpen = true;
      openedModal = true;
    }
  }
  renderApp();
  if (openedModal) {
    focusModalInitialControl("courseDetailModal");
  }
  if (scrollIntoView && uiState.selectedCourseId) {
    requestAnimationFrame(() => {
      const card = document.querySelector(
        `[data-course-card="${uiState.selectedCourseId}"]`,
      );
      if (card) {
        card.scrollIntoView({ behavior: getScrollBehavior(), block: "center" });
      }
    });
  }
}

function exportCurrentProgress() {
  const payload = buildExportPayload(appState);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const dateStamp = payload.exportedAt.slice(0, 10);
  anchor.href = url;
  anchor.download = `bracu-course-tracker-backup-v${CURRENT_SCHEMA_VERSION}-${dateStamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showToast("Full progress backup exported as JSON.", "success");
}

function completeOnboarding({
  major,
  placement,
  name,
  targetView = "roadmap",
}) {
  appState.onboardingCompleted = true;
  appState.major = major;
  appState.placement = placement;
  rememberPlacement(appState, major, placement);
  appState.studentName = (name || "").trim();
  uiState.onboarding.active = false;
  uiState.onboarding.isPlacementPickerOnly = false;
  uiState.onboarding.returnToView = null;
  uiState.activeView = targetView || "roadmap";
  uiState.selectedCourseId = null;
  uiState.hoveredCourseId = null;
  uiState.detailModalOpen = false;
  uiState.planner.targetSemIndex = 0;
  saveAppState(appState);
  renderApp();
  window.scrollTo({ top: 0, behavior: getScrollBehavior() });
  const labelText = majorUsesPlacementChoice(major)
    ? `${major} · ${PLACEMENT_LABELS[placement]}`
    : major;
  showToast(`Loaded ${labelText} course roadmap.`);
}

function bindEvents() {
  document.addEventListener("click", (e) => {
    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      const action = actionEl.dataset.action;

      if (action === "onboarding-select-major") {
        const chosen = normalizeMajor(actionEl.dataset.major);
        if (chosen) {
          uiState.onboarding.draftMajor = chosen;
          if (!majorUsesPlacementChoice(chosen)) {
            uiState.onboarding.draftPlacement = getPlacementsForMajor(chosen)[0];
          } else if (
            !isValidMajorPlacementPair(chosen, uiState.onboarding.draftPlacement)
          ) {
            uiState.onboarding.draftPlacement = null;
          }
          renderApp();
        }
        return;
      }

      if (action === "onboarding-next") {
        const draftMajor = normalizeMajor(uiState.onboarding.draftMajor);
        if (!draftMajor) {
          showToast("Please select your degree major to continue.", "warn");
          return;
        }
        if (!majorUsesPlacementChoice(draftMajor)) {
          completeOnboarding({
            major: draftMajor,
            placement: getPlacementsForMajor(draftMajor)[0],
            name: uiState.onboarding.draftName,
            targetView: "roadmap",
          });
          return;
        }
        if (
          !isValidMajorPlacementPair(
            draftMajor,
            uiState.onboarding.draftPlacement,
          )
        ) {
          uiState.onboarding.draftPlacement = null;
        }
        uiState.onboarding.step = 2;
        renderApp();
        return;
      }

      if (action === "onboarding-back") {
        uiState.onboarding.step = 1;
        uiState.onboarding.isPlacementPickerOnly = false;
        renderApp();
        return;
      }

      if (action === "onboarding-select-placement") {
        const chosen = normalizePlacementCombination(actionEl.dataset.placement);
        if (chosen) {
          uiState.onboarding.draftPlacement = chosen;
          renderApp();
        }
        return;
      }

      if (action === "onboarding-confirm") {
        const major = normalizeMajor(uiState.onboarding.draftMajor);
        const placement = normalizePlacementCombination(
          uiState.onboarding.draftPlacement,
        );
        if (!major || !placement || !isValidMajorPlacementPair(major, placement)) {
          showToast(
            "Please select both your major and placement combination.",
            "warn",
          );
          return;
        }
        const targetView =
          uiState.onboarding.isPlacementPickerOnly && uiState.onboarding.returnToView
            ? uiState.onboarding.returnToView
            : "roadmap";
        completeOnboarding({
          major,
          placement,
          name: uiState.onboarding.draftName,
          targetView,
        });
        return;
      }

      if (action === "onboarding-cancel") {
        if (hasValidProfile(appState)) {
          uiState.onboarding.active = false;
          uiState.onboarding.isPlacementPickerOnly = false;
          uiState.onboarding.returnToView = null;
          renderApp();
        }
        return;
      }

      if (action === "launch-onboarding") {
        uiState.mobileMenuOpen = false;
        uiState.detailModalOpen = false;
        uiState.resetDialogOpen = false;
        uiState.onboarding = {
          active: true,
          step: 1,
          draftMajor: appState.major,
          draftPlacement: appState.placement,
          draftName: appState.studentName || "",
          isPlacementPickerOnly: false,
          returnToView: null,
        };
        renderApp();
        window.scrollTo({ top: 0, behavior: getScrollBehavior() });
        return;
      }

      if (action === "navigate") {
        uiState.activeView = actionEl.dataset.view;
        uiState.mobileMenuOpen = false;
        uiState.detailModalOpen = false;
        renderApp();
        window.scrollTo({ top: 0, behavior: getScrollBehavior() });
        return;
      }

      if (action === "toggle-theme") {
        appState.theme = appState.theme === "dark" ? "light" : "dark";
        saveAppState(appState);
        renderApp();
        return;
      }

      if (action === "toggle-mobile-menu") {
        uiState.mobileMenuOpen = !uiState.mobileMenuOpen;
        renderApp();
        return;
      }

      if (action === "set-major") {
        const nextMajor = normalizeMajor(actionEl.dataset.major);
        if (nextMajor && nextMajor !== appState.major) {
          rememberPlacement(appState, appState.major, appState.placement);

          let nextPlacement = null;
          if (!majorUsesPlacementChoice(nextMajor)) {
            nextPlacement = getPlacementsForMajor(nextMajor)[0];
          } else if (!majorUsesPlacementChoice(appState.major)) {
            nextPlacement = getSavedPlacementForMajor(appState, nextMajor);
            if (!nextPlacement) {
              uiState.mobileMenuOpen = false;
              uiState.detailModalOpen = false;
              uiState.resetDialogOpen = false;
              uiState.onboarding = {
                active: true,
                step: 2,
                draftMajor: nextMajor,
                draftPlacement: null,
                draftName: appState.studentName || "",
                isPlacementPickerOnly: true,
                returnToView: uiState.activeView,
              };
              renderApp();
              window.scrollTo({ top: 0, behavior: getScrollBehavior() });
              return;
            }
          } else {
            nextPlacement = isValidMajorPlacementPair(nextMajor, appState.placement)
              ? appState.placement
              : getSavedPlacementForMajor(appState, nextMajor) ||
                getPlacementsForMajor(nextMajor)[0];
          }

          appState.major = nextMajor;
          appState.placement = nextPlacement;
          rememberPlacement(appState, nextMajor, nextPlacement);
          uiState.selectedCourseId = null;
          uiState.hoveredCourseId = null;
          uiState.detailModalOpen = false;
          uiState.planner.targetSemIndex = 0;
          saveAppState(appState);
          renderApp();
          showToast(
            majorUsesPlacementChoice(nextMajor)
              ? `Switched to ${nextMajor} (${PLACEMENT_LABELS[appState.placement]})`
              : `Switched to ${nextMajor}`,
          );
        }
        return;
      }

      if (action === "set-placement") {
        const nextPlacement = normalizePlacementCombination(
          actionEl.dataset.placement,
        );
        if (
          nextPlacement &&
          nextPlacement !== appState.placement &&
          isValidMajorPlacementPair(appState.major, nextPlacement)
        ) {
          appState.placement = nextPlacement;
          rememberPlacement(appState, appState.major, nextPlacement);
          uiState.selectedCourseId = null;
          uiState.hoveredCourseId = null;
          uiState.detailModalOpen = false;
          uiState.planner.targetSemIndex = 0;
          saveAppState(appState);
          renderApp();
          showToast(
            `Placement updated: ${appState.major} · ${PLACEMENT_LABELS[nextPlacement]}`,
          );
        }
        return;
      }

      if (action === "inspect-recommended" || action === "inspect-from-dashboard") {
        const courseId = actionEl.dataset.courseId;
        uiState.activeView = "roadmap";
        uiState.stateFilter = "all";
        selectCourse(courseId, {
          toggleIfSame: false,
          openModalOnCompact: false,
          scrollIntoView: true,
        });
        return;
      }

      if (action === "select-course") {
        const courseId = actionEl.dataset.courseId;
        selectCourse(courseId, {
          toggleIfSame: false,
          openModalOnCompact: false,
          scrollIntoView: true,
        });
        return;
      }

      if (action === "clear-selection") {
        const wasModal = uiState.detailModalOpen;
        uiState.selectedCourseId = null;
        uiState.hoveredCourseId = null;
        uiState.detailModalOpen = false;
        renderApp();
        if (wasModal) restoreFocusAfterModal();
        return;
      }

      if (action === "close-detail-modal") {
        uiState.detailModalOpen = false;
        renderApp();
        restoreFocusAfterModal();
        return;
      }

      if (action === "open-detail-modal") {
        if (uiState.selectedCourseId) {
          captureFocusBeforeModal();
          uiState.detailModalOpen = true;
          renderApp();
          focusModalInitialControl("courseDetailModal");
        }
        return;
      }

      if (action === "roadmap-zoom-in") {
        applyRoadmapZoomInPlace(uiState.roadmapZoom + 0.15);
        return;
      }

      if (action === "roadmap-zoom-out") {
        applyRoadmapZoomInPlace(uiState.roadmapZoom - 0.15);
        return;
      }

      if (action === "roadmap-zoom-reset") {
        applyRoadmapZoomInPlace(1);
        return;
      }

      if (action === "toggle-all-lines") {
        uiState.showAllLines = !uiState.showAllLines;
        renderApp();
        return;
      }

      if (action === "toggle-show-all-rec") {
        uiState.showAllRecommended = !uiState.showAllRecommended;
        renderApp();
        return;
      }

      if (action === "toggle-course-btn") {
        const courseId = actionEl.dataset.courseId;
        const wantDone = actionEl.dataset.nextDone === "true";
        handleToggleCourse(courseId, wantDone);
        return;
      }

      if (action === "export-progress") {
        exportCurrentProgress();
        return;
      }

      if (action === "trigger-import-json") {
        captureFocusBeforeModal();
        const fileInput = document.getElementById("importProgressInput");
        if (fileInput) {
          fileInput.value = "";
          fileInput.click();
        }
        return;
      }

      if (action === "close-import-dialog") {
        uiState.importPreview = null;
        renderApp();
        restoreFocusAfterModal();
        return;
      }

      if (action === "confirm-import-progress") {
        const pending = uiState.importPreview;
        if (!pending) return;

        const nextState = pending.appState;
        appState.schemaVersion = nextState.schemaVersion;
        appState.onboardingCompleted = nextState.onboardingCompleted;
        appState.major = nextState.major;
        appState.placement = nextState.placement;
        appState.theme = nextState.theme;
        appState.studentName = nextState.studentName;
        appState.lastPlacements = nextState.lastPlacements || {};
        appState.configs = nextState.configs;

        saveAppState(appState);

        uiState.importPreview = null;
        uiState.selectedCourseId = null;
        uiState.hoveredCourseId = null;
        uiState.detailModalOpen = false;
        uiState.planner.targetSemIndex = 0;
        uiState.onboarding = {
          active: !hasValidProfile(appState),
          step: 1,
          draftMajor: appState.major,
          draftPlacement: appState.placement,
          draftName: appState.studentName || "",
          isPlacementPickerOnly: false,
          returnToView: null,
        };

        renderApp();

        const trackCount = pending.preview.importedTrackCount;
        showToast(
          `Progress imported successfully (${trackCount} track${trackCount === 1 ? "" : "s"} loaded).`,
          "success",
        );
        if (pending.warnings.length > 0) {
          showToast(
            `Applied ${pending.warnings.length} validation adjustment${pending.warnings.length === 1 ? "" : "s"} during import.`,
            "warn",
          );
        }
        return;
      }

      if (action === "planner-set-target") {
        const idx = Number.parseInt(actionEl.dataset.semIndex, 10);
        if (Number.isInteger(idx) && idx >= 0) {
          uiState.planner.targetSemIndex = idx;
          renderApp();
        }
        return;
      }

      if (action === "planner-add-semester") {
        const configState = getActiveConfigState();
        const plan = ensurePlanState(configState);
        const created = addPlannedSemester(plan);
        uiState.planner.targetSemIndex = plan.semesters.length - 1;
        saveAppState(appState);
        renderApp();
        showToast(`Added "${created.label}" to Semester Planner.`);
        return;
      }

      if (action === "planner-remove-semester") {
        const idx = Number.parseInt(actionEl.dataset.semIndex, 10);
        const sequence = getActiveSequence();
        const configState = getActiveConfigState();
        const plan = ensurePlanState(configState);
        const res = removePlannedSemester(idx, plan, sequence, configState);
        if (!res.ok) {
          showToast(res.reason, "warn");
          return;
        }
        if (uiState.planner.targetSemIndex >= plan.semesters.length) {
          uiState.planner.targetSemIndex = plan.semesters.length - 1;
        }
        saveAppState(appState);
        renderApp();
        if (res.cascadedIds.length > 0) {
          const cascadedNames = res.cascadedIds
            .map((id) =>
              getCourseDisplayCode(
                sequence.courseMap[id] || { id, code: id },
                configState.text,
              ),
            )
            .join(", ");
          showToast(
            `Removed ${res.removedLabel} and cascaded dependent planned courses: ${cascadedNames}`,
            "warn",
          );
        } else {
          showToast(`Removed ${res.removedLabel}.`);
        }
        return;
      }

      if (action === "planner-add-course") {
        const courseId = actionEl.dataset.courseId;
        const sequence = getActiveSequence();
        const configState = getActiveConfigState();
        const plan = ensurePlanState(configState);
        const safeIdx = Math.max(
          0,
          Math.min(uiState.planner.targetSemIndex, plan.semesters.length - 1),
        );
        const res = addCourseToPlan(
          courseId,
          safeIdx,
          plan,
          sequence,
          configState,
        );
        if (!res.ok) {
          showToast(res.reason, "error");
          return;
        }
        saveAppState(appState);
        renderApp();
        const display = getCourseDisplayCode(
          sequence.courseMap[courseId] || { id: courseId, code: courseId },
          configState.text,
        );
        if (res.spWarnings.length > 0) {
          showToast(
            `Added ${display} to ${plan.semesters[safeIdx].label}. Advisory: ${res.spWarnings.join(" ")}`,
            "warn",
          );
        } else {
          showToast(
            `Added ${display} to ${plan.semesters[safeIdx].label}.`,
            "success",
          );
        }
        return;
      }

      if (action === "planner-remove-course") {
        const courseId = actionEl.dataset.courseId;
        const sequence = getActiveSequence();
        const configState = getActiveConfigState();
        const plan = ensurePlanState(configState);
        const res = removeCourseFromPlan(courseId, plan, sequence, configState);
        saveAppState(appState);
        renderApp();
        const display = getCourseDisplayCode(
          sequence.courseMap[courseId] || { id: courseId, code: courseId },
          configState.text,
        );
        if (res.cascadedIds.length > 0) {
          const cascadedNames = res.cascadedIds
            .map((id) =>
              getCourseDisplayCode(
                sequence.courseMap[id] || { id, code: id },
                configState.text,
              ),
            )
            .join(", ");
          showToast(
            `Removed ${display} and cascaded dependent planned courses: ${cascadedNames}`,
            "warn",
          );
        } else {
          showToast(`Removed ${display} from plan.`);
        }
        return;
      }

      if (action === "planner-move-course") {
        const courseId = actionEl.dataset.courseId;
        const targetIdx = Number.parseInt(actionEl.dataset.targetSem, 10);
        const sequence = getActiveSequence();
        const configState = getActiveConfigState();
        const plan = ensurePlanState(configState);
        const res = moveCourseInPlan(
          courseId,
          targetIdx,
          plan,
          sequence,
          configState,
        );
        if (!res.ok) {
          showToast(res.reason, "error");
          return;
        }
        saveAppState(appState);
        renderApp();
        const display = getCourseDisplayCode(
          sequence.courseMap[courseId] || { id: courseId, code: courseId },
          configState.text,
        );
        if (res.cascadedIds.length > 0) {
          const cascadedNames = res.cascadedIds
            .map((id) =>
              getCourseDisplayCode(
                sequence.courseMap[id] || { id, code: id },
                configState.text,
              ),
            )
            .join(", ");
          showToast(
            `Moved ${display} to ${plan.semesters[targetIdx].label}. Cascaded dependent courses: ${cascadedNames}`,
            "warn",
          );
        }
        return;
      }

      if (action === "planner-clear-all") {
        const configState = getActiveConfigState();
        configState.plan = createDefaultPlanState();
        uiState.planner.targetSemIndex = 0;
        saveAppState(appState);
        renderApp();
        showToast("Cleared semester plan for current track.");
        return;
      }

      if (action === "progress-next-filter") {
        uiState.progress.nextFilter = actionEl.dataset.filter || "all";
        renderApp();
        return;
      }

      if (action === "progress-chain-filter") {
        uiState.progress.chainFilter = actionEl.dataset.filter || "all";
        renderApp();
        return;
      }

      if (action === "open-reset-dialog") {
        captureFocusBeforeModal();
        uiState.resetDialogOpen = true;
        renderApp();
        focusModalInitialControl("confirmModal");
        return;
      }

      if (action === "close-reset-dialog") {
        uiState.resetDialogOpen = false;
        renderApp();
        restoreFocusAfterModal();
        return;
      }

      if (action === "confirm-reset-progress") {
        uiState.resetDialogOpen = false;
        resetConfigState(appState, appState.major, appState.placement);
        uiState.selectedCourseId = null;
        uiState.hoveredCourseId = null;
        uiState.detailModalOpen = false;
        uiState.planner.targetSemIndex = 0;
        renderApp();
        restoreFocusAfterModal();
        showToast(
          `Cleared progress for ${majorUsesPlacementChoice(appState.major) ? `${appState.major} · ${PLACEMENT_LABELS[appState.placement]}` : appState.major}.`,
        );
        return;
      }
    }

    if (e.target.closest("[data-stop-card-select]")) {
      return;
    }
    const card = e.target.closest("[data-course-card]");
    if (card) {
      selectCourse(card.dataset.courseCard, {
        toggleIfSame: true,
        openModalOnCompact: true,
        scrollIntoView: false,
      });
    }
  });

  // Smooth hover & keyboard-focus dependency spotlight without full DOM teardown
  function updateSpotlightHover(nextCourseId) {
    if (
      uiState.onboarding.active ||
      uiState.activeView !== "roadmap" ||
      uiState.selectedCourseId
    ) {
      return;
    }
    if (nextCourseId !== uiState.hoveredCourseId) {
      uiState.hoveredCourseId = nextCourseId;
      const sequence = getActiveSequence();
      const configState = getActiveConfigState();
      syncRoadmapFocusDOM({
        sequence,
        configState,
        focusCourseId: uiState.hoveredCourseId,
        searchQuery: uiState.searchQuery,
      });
      drawRoadmapConnectors({
        sequence,
        focusCourseId: uiState.hoveredCourseId,
        showAllLines: uiState.showAllLines,
        showSoftLines: true,
      });
    }
  }

  document.addEventListener("mouseover", (e) => {
    const card = e.target.closest("[data-course-card]");
    updateSpotlightHover(card ? card.dataset.courseCard : null);
  });

  document.addEventListener("focusin", (e) => {
    const card = e.target.closest?.("[data-course-card]");
    if (card) {
      updateSpotlightHover(card.dataset.courseCard);
    }
  });

  document.addEventListener("focusout", (e) => {
    const nextCard = e.relatedTarget?.closest?.("[data-course-card]");
    if (!nextCard && uiState.hoveredCourseId && !uiState.selectedCourseId) {
      updateSpotlightHover(null);
    }
  });

  document.addEventListener("mouseleave", () => {
    updateSpotlightHover(null);
  });

  // Desktop drag-to-pan on empty roadmap viewport canvas
  let dragPanState = null;
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.pointerType === "touch") return;
    const viewport = e.target.closest?.("#roadmapViewport");
    if (!viewport) return;
    if (
      e.target.closest(
        "[data-course-card], button, input, select, label, a, [data-stop-card-select]",
      )
    ) {
      return;
    }
    dragPanState = {
      viewport,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: viewport.scrollLeft,
      scrollTop: viewport.scrollTop,
    };
    viewport.classList.add("cursor-grabbing", "select-none");
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragPanState) return;
    const dx = e.clientX - dragPanState.startX;
    const dy = e.clientY - dragPanState.startY;
    dragPanState.viewport.scrollLeft = dragPanState.scrollLeft - dx;
    dragPanState.viewport.scrollTop = dragPanState.scrollTop - dy;
  });

  window.addEventListener("pointerup", () => {
    if (!dragPanState) return;
    dragPanState.viewport.classList.remove("cursor-grabbing", "select-none");
    dragPanState = null;
  });

  // Ctrl / Meta + wheel smooth zoom inside roadmap viewport
  document.addEventListener(
    "wheel",
    (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const viewport = e.target.closest?.("#roadmapViewport");
      if (!viewport) return;
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.1 : -0.1;
      applyRoadmapZoomInPlace(uiState.roadmapZoom + step);
    },
    { passive: false },
  );

  document.addEventListener("change", (e) => {
    const target = e.target;
    const action = target.dataset?.action;

    if (action === "toggle-course") {
      handleToggleCourse(target.dataset.courseId, target.checked);
      return;
    }

    if (action === "select-placement-dropdown") {
      const nextPlacement = normalizePlacementCombination(target.value);
      if (
        nextPlacement &&
        nextPlacement !== appState.placement &&
        isValidMajorPlacementPair(appState.major, nextPlacement)
      ) {
        appState.placement = nextPlacement;
        rememberPlacement(appState, appState.major, nextPlacement);
        uiState.selectedCourseId = null;
        uiState.hoveredCourseId = null;
        uiState.detailModalOpen = false;
        uiState.planner.targetSemIndex = 0;
        saveAppState(appState);
        renderApp();
        showToast(
          `Placement updated: ${appState.major} · ${PLACEMENT_LABELS[nextPlacement]}`,
        );
      }
      return;
    }

    if (action === "planner-select-target") {
      const idx = Number.parseInt(target.value, 10);
      if (Number.isInteger(idx) && idx >= 0) {
        uiState.planner.targetSemIndex = idx;
        renderApp();
      }
      return;
    }

    if (action === "planner-filter") {
      uiState.planner.filter = target.value;
      renderApp();
      return;
    }

    if (action === "filter-state") {
      uiState.stateFilter = target.value;
      renderApp();
      return;
    }

    if (action === "import-progress-file") {
      const file = target.files?.[0];
      target.value = "";
      if (!file) return;

      if (file.size > MAX_IMPORT_BYTES) {
        showToast("Import failed: file exceeds the 2 MB limit.", "error");
        return;
      }

      file
        .text()
        .then((rawText) => {
          const result = validateAndPrepareImport(rawText, appState);
          if (!result.ok) {
            showToast(`Import failed: ${result.error}`, "error");
            return;
          }
          uiState.importPreview = {
            fileName: file.name || "backup.json",
            ...result,
          };
          captureFocusBeforeModal();
          renderApp();
          focusModalInitialControl("importModal");
        })
        .catch(() => {
          showToast("Import failed: could not read the selected file.", "error");
        });
      return;
    }

    if (action === "toggle-waive") {
      const courseId = target.dataset.courseId;
      const sequence = getActiveSequence();
      const configState = getActiveConfigState();
      if (target.checked) {
        configState.waived[courseId] = true;
        delete configState.done[courseId];
      } else {
        delete configState.waived[courseId];
      }
      const plan = ensurePlanState(configState);
      const planReconcile = reconcilePlanWithPrerequisites(
        plan,
        sequence,
        configState,
      );
      saveAppState(appState);
      renderApp();
      showToast(
        `${courseId} ${target.checked ? "waived" : "restored as required"}.`,
      );
      if (planReconcile.cascadedIds.length > 0) {
        const cascadedNames = planReconcile.cascadedIds
          .map((id) =>
            getCourseDisplayCode(
              sequence.courseMap[id] || { id, code: id },
              configState.text,
            ),
          )
          .join(", ");
        showToast(
          `Removed dependent courses from Semester Planner: ${cascadedNames}`,
          "warn",
        );
      }
    }
  });

  document.addEventListener("input", (e) => {
    const target = e.target;
    const action = target.dataset?.action;

    if (action === "search-courses") {
      uiState.searchQuery = target.value;
      if (uiState.searchQuery.trim().length > 0 && !uiState.selectedCourseId) {
        uiState.hoveredCourseId = null;
      }
      const sequence = getActiveSequence();
      const configState = getActiveConfigState();
      syncRoadmapFocusDOM({
        sequence,
        configState,
        focusCourseId: uiState.selectedCourseId || uiState.hoveredCourseId,
        searchQuery: uiState.searchQuery,
      });
      return;
    }

    if (action === "edit-course-code") {
      const courseId = target.dataset.courseId;
      const configState = getActiveConfigState();
      configState.text[courseId] = target.value;
      saveAppState(appState);
      document
        .querySelectorAll(
          `[data-action="edit-course-code"][data-course-id="${courseId}"]`,
        )
        .forEach((other) => {
          if (other !== target) {
            other.value = target.value;
          }
        });
      return;
    }

    if (action === "onboarding-edit-name") {
      uiState.onboarding.draftName = target.value;
      return;
    }

    if (action === "planner-search") {
      uiState.planner.searchQuery = target.value;
      renderApp();
      return;
    }

    if (action === "planner-rename-semester") {
      const idx = Number.parseInt(target.dataset.semIndex, 10);
      const configState = getActiveConfigState();
      const plan = ensurePlanState(configState);
      const sem = plan.semesters[idx];
      if (!sem) return;
      const cleanLabel = target.value.trim().slice(0, 60) || `Planned Sem ${idx + 1}`;
      sem.label = cleanLabel;
      saveAppState(appState);
      const opt = document.querySelector(`#plannerTargetSelect option[value="${idx}"]`);
      if (opt) {
        opt.textContent = `${cleanLabel} (${sem.courseIds.length})`;
      }
      if (idx === uiState.planner.targetSemIndex) {
        const pickerTitle = document.getElementById("plannerPickerTargetTitle");
        if (pickerTitle) pickerTitle.textContent = cleanLabel;
      }
      return;
    }

    if (action === "edit-student-name") {
      appState.studentName = target.value;
      saveAppState(appState);
      renderHeader(getActiveSequence());
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      const activeModal = getActiveModalEl();
      if (activeModal) {
        const dialog = activeModal.querySelector('[role="dialog"]') || activeModal;
        const focusables = getFocusableElements(dialog);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !activeModal.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !activeModal.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
    }

    if (e.key === "Escape") {
      if (uiState.importPreview) {
        uiState.importPreview = null;
        renderApp();
        restoreFocusAfterModal();
        return;
      }
      if (uiState.resetDialogOpen) {
        uiState.resetDialogOpen = false;
        renderApp();
        restoreFocusAfterModal();
        return;
      }
      if (uiState.detailModalOpen) {
        uiState.detailModalOpen = false;
        renderApp();
        restoreFocusAfterModal();
        return;
      }
      if (uiState.mobileMenuOpen) {
        uiState.mobileMenuOpen = false;
        renderApp();
        return;
      }
      if (uiState.selectedCourseId) {
        uiState.selectedCourseId = null;
        renderApp();
        return;
      }
    }

    if (
      (e.key === "Enter" || e.key === " ") &&
      e.target.hasAttribute("data-course-card")
    ) {
      e.preventDefault();
      selectCourse(e.target.dataset.courseCard, {
        toggleIfSame: true,
        openModalOnCompact: true,
        scrollIntoView: false,
      });
    }
  });

  window.addEventListener("resize", () => {
    redrawLinesForActiveState();
  });
}

bindEvents();
renderApp();

const migrationNotice = consumePendingMigrationNotice();
if (migrationNotice) {
  saveAppState(appState);
  showToast(migrationNotice, "warn");
}
