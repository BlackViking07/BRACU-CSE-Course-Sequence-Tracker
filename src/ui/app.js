import {
  PLACEMENT_LABELS,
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
import {
  getConfigState,
  hasValidProfile,
  loadAppState,
  resetConfigState,
  saveAppState,
} from "./storage.js";
import { renderOnboardingView } from "./views/onboardingView.js";
import { renderProgressView } from "./views/progressView.js";
import {
  renderCourseDetailsPanel,
  renderRoadmapView,
  syncRoadmapFocusDOM,
} from "./views/roadmapView.js";
import { renderSettingsView } from "./views/settingsView.js";

const NAV_ITEMS = [
  { id: "roadmap", label: "Course Roadmap", icon: "sequence" },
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
  resetDialogOpen: false,
  onboarding: {
    active: !hasValidProfile(appState),
    step: 1,
    draftMajor: appState.major,
    draftPlacement: appState.placement,
    draftName: appState.studentName || "",
  },
};

let toastTimer = null;
function showToast(message, tone = "info") {
  const el = document.getElementById("appToast");
  if (!el) return;

  el.textContent = message;
  el.className =
    "fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-md border text-xs sm:text-sm font-medium shadow-lg transition-all duration-200 max-w-[92vw] text-center pointer-events-none opacity-100 translate-y-0 " +
    (tone === "error"
      ? "bg-rose-950 text-rose-50 border-rose-700"
      : tone === "warn"
        ? "bg-amber-950 text-amber-50 border-amber-700"
        : "bg-[#0f2447] text-white border-blue-800 dark:bg-slate-800 dark:border-slate-700");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add("opacity-0", "translate-y-2");
  }, 3400);
}

function applyTheme() {
  const root = document.documentElement;
  if (appState.theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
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

  const desktopNavHtml = NAV_ITEMS.map((item) => {
    const active = uiState.activeView === item.id;
    return `
      <button type="button" data-action="navigate" data-view="${item.id}"
        aria-current="${active ? "page" : "false"}"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          active
            ? "bg-[#0f2447] text-white dark:bg-blue-600"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800"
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
        class="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
          active
            ? "bg-[#0f2447] text-white dark:bg-blue-600"
            : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        }">
        ${icon(item.icon, "w-4 h-4")}
        <span>${item.label}</span>
      </button>
    `;
  }).join("");

  headerEl.innerHTML = `
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
      <button type="button" data-action="navigate" data-view="roadmap"
        class="flex items-center gap-2.5 text-left min-w-0 cursor-pointer shrink-0">
        <span class="w-8 h-8 rounded-md bg-[#0f2447] dark:bg-blue-600 text-white inline-flex items-center justify-center shrink-0">
          ${icon("graduation", "w-4 h-4")}
        </span>
        <span class="font-bold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
          BRACU Course Roadmap
        </span>
      </button>

      <nav aria-label="Primary Navigation" class="hidden md:flex items-center gap-1">
        ${desktopNavHtml}
      </nav>

      <div class="flex items-center gap-2 shrink-0">
        <button type="button" data-action="navigate" data-view="settings"
          title="Profile and placement settings"
          class="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 whitespace-nowrap cursor-pointer">
          ${icon("user", "w-3.5 h-3.5 text-slate-500 dark:text-slate-400")}
          <span>${profileLabel}</span>
          <span class="text-slate-400">·</span>
          <span class="font-mono font-semibold">${escapeHtml(sequence.major)} (${escapeHtml(PLACEMENT_LABELS[sequence.placementCombination])})</span>
        </button>

        <button type="button" data-action="toggle-theme"
          aria-label="${appState.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}"
          title="${appState.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}"
          class="p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0">
          ${icon(appState.theme === "dark" ? "sun" : "moon", "w-4 h-4")}
        </button>

        <button type="button" data-action="toggle-mobile-menu"
          aria-expanded="${uiState.mobileMenuOpen ? "true" : "false"}"
          aria-label="Toggle navigation menu"
          class="md:hidden p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0">
          ${icon(uiState.mobileMenuOpen ? "close" : "menu", "w-4 h-4")}
        </button>
      </div>
    </div>

    ${
      uiState.mobileMenuOpen
        ? `<div class="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1">
            ${mobileNavHtml}
            <div class="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
              <span>${profileLabel}</span>
              <span class="font-mono font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(sequence.major)} · ${escapeHtml(sequence.label)}</span>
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
    <div data-action="close-detail-modal" class="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"></div>
    <div role="dialog" aria-modal="true" aria-label="Course details for ${escapeHtml(selectedCourse.code)}"
      class="relative z-10 w-full max-w-md max-h-[88vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl">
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

  modalEl.classList.remove("hidden");
  modalEl.innerHTML = `
    <div data-action="close-reset-dialog" class="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"></div>
    <div role="dialog" aria-modal="true" aria-labelledby="resetDialogTitle"
      class="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl p-5 space-y-4">
      <div class="flex items-start gap-3">
        <div class="w-9 h-9 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 inline-flex items-center justify-center shrink-0">
          ${icon("alertTriangle", "w-5 h-5")}
        </div>
        <div class="min-w-0">
          <h2 id="resetDialogTitle" class="text-base font-bold text-slate-900 dark:text-white">
            Reset Track Progress?
          </h2>
          <p class="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            This will clear completion data (${completedCount} completed${waivedCount > 0 ? `, ${waivedCount} waived` : ""}) and custom course codes for
            <span class="font-mono font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(sequence.major)} · ${escapeHtml(sequence.label)}</span>
            only.
          </p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
            Progress saved for all other majors and placement combinations will remain untouched.
          </p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button type="button" data-action="close-reset-dialog"
          class="px-3.5 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
          Cancel
        </button>
        <button type="button" data-action="confirm-reset-progress"
          class="px-3.5 py-2 text-xs font-semibold rounded-md bg-rose-600 hover:bg-rose-700 text-white cursor-pointer">
          Clear Track Progress
        </button>
      </div>
    </div>
  `;
}

function redrawLinesForActiveState() {
  if (uiState.onboarding.active || !hasValidProfile(appState)) return;
  if (uiState.activeView !== "roadmap") return;
  const sequence = getActiveSequence();
  const focusCourseId = uiState.selectedCourseId || uiState.hoveredCourseId;
  requestAnimationFrame(() => {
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

  if (uiState.onboarding.active || !hasValidProfile(appState)) {
    uiState.onboarding.active = true;
    uiState.resetDialogOpen = false;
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

  if (uiState.activeView === "roadmap") {
    mainEl.innerHTML = renderRoadmapView({
      appState,
      sequence,
      configState,
      uiState,
    });
  } else if (uiState.activeView === "progress") {
    mainEl.innerHTML = renderProgressView({ sequence, configState });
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
  redrawLinesForActiveState();

  if (wasSearchFocused) {
    const nextSearch = document.getElementById("courseSearchInput");
    if (nextSearch) {
      nextSearch.focus();
      if (searchSelStart !== null && searchSelEnd !== null) {
        nextSearch.setSelectionRange(searchSelStart, searchSelEnd);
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

  saveAppState(appState);
  renderApp();
}

function selectCourse(
  courseId,
  { toggleIfSame = false, openModalOnCompact = true, scrollIntoView = false } = {},
) {
  if (toggleIfSame && uiState.selectedCourseId === courseId) {
    uiState.selectedCourseId = null;
    uiState.detailModalOpen = false;
  } else {
    uiState.selectedCourseId = courseId;
    uiState.hoveredCourseId = null;
    const isCompact = window.innerWidth < 1280;
    if (openModalOnCompact && isCompact) {
      uiState.detailModalOpen = true;
    }
  }
  renderApp();
  if (scrollIntoView && uiState.selectedCourseId) {
    requestAnimationFrame(() => {
      const card = document.querySelector(
        `[data-course-card="${uiState.selectedCourseId}"]`,
      );
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }
}

function exportCurrentProgress() {
  const sequence = getActiveSequence();
  const configState = getActiveConfigState();
  const payload = {
    exportedAt: new Date().toISOString(),
    major: sequence.major,
    placement: sequence.placementCombination,
    label: sequence.label,
    studentName: appState.studentName || undefined,
    progress: configState,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `bracu-${sequence.major.toLowerCase()}-${sequence.placementCombination.toLowerCase()}-progress.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showToast("Progress exported as JSON.");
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
          renderApp();
        }
        return;
      }

      if (action === "onboarding-next") {
        if (!normalizeMajor(uiState.onboarding.draftMajor)) {
          showToast("Please select your major (CS or CSE) to continue.", "warn");
          return;
        }
        uiState.onboarding.step = 2;
        renderApp();
        return;
      }

      if (action === "onboarding-back") {
        uiState.onboarding.step = 1;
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
        if (!major || !placement) {
          showToast(
            "Please select both your major and placement combination.",
            "warn",
          );
          return;
        }
        appState.onboardingCompleted = true;
        appState.major = major;
        appState.placement = placement;
        appState.studentName = (uiState.onboarding.draftName || "").trim();
        uiState.onboarding.active = false;
        uiState.activeView = "roadmap";
        uiState.selectedCourseId = null;
        uiState.hoveredCourseId = null;
        uiState.detailModalOpen = false;
        saveAppState(appState);
        renderApp();
        window.scrollTo({ top: 0, behavior: "smooth" });
        showToast(
          `Loaded ${major} · ${PLACEMENT_LABELS[placement]} course roadmap.`,
        );
        return;
      }

      if (action === "onboarding-cancel") {
        if (hasValidProfile(appState)) {
          uiState.onboarding.active = false;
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
        };
        renderApp();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (action === "navigate") {
        uiState.activeView = actionEl.dataset.view;
        uiState.mobileMenuOpen = false;
        uiState.detailModalOpen = false;
        renderApp();
        window.scrollTo({ top: 0, behavior: "smooth" });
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
          appState.major = nextMajor;
          uiState.selectedCourseId = null;
          uiState.hoveredCourseId = null;
          uiState.detailModalOpen = false;
          saveAppState(appState);
          renderApp();
          showToast(
            `Switched to ${nextMajor} (${PLACEMENT_LABELS[appState.placement]})`,
          );
        }
        return;
      }

      if (action === "set-placement") {
        const nextPlacement = normalizePlacementCombination(
          actionEl.dataset.placement,
        );
        if (nextPlacement && nextPlacement !== appState.placement) {
          appState.placement = nextPlacement;
          uiState.selectedCourseId = null;
          uiState.hoveredCourseId = null;
          uiState.detailModalOpen = false;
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
        uiState.selectedCourseId = null;
        uiState.hoveredCourseId = null;
        uiState.detailModalOpen = false;
        renderApp();
        return;
      }

      if (action === "close-detail-modal") {
        uiState.detailModalOpen = false;
        renderApp();
        return;
      }

      if (action === "open-detail-modal") {
        if (uiState.selectedCourseId) {
          uiState.detailModalOpen = true;
          renderApp();
          requestAnimationFrame(() => {
            document
              .querySelector('#courseDetailModal [data-action="close-detail-modal"]')
              ?.focus();
          });
        }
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

      if (action === "open-reset-dialog") {
        uiState.resetDialogOpen = true;
        renderApp();
        requestAnimationFrame(() => {
          document
            .querySelector('#confirmModal [data-action="close-reset-dialog"]')
            ?.focus();
        });
        return;
      }

      if (action === "close-reset-dialog") {
        uiState.resetDialogOpen = false;
        renderApp();
        return;
      }

      if (action === "confirm-reset-progress") {
        uiState.resetDialogOpen = false;
        resetConfigState(appState, appState.major, appState.placement);
        uiState.selectedCourseId = null;
        uiState.hoveredCourseId = null;
        uiState.detailModalOpen = false;
        renderApp();
        showToast(
          `Cleared progress for ${appState.major} · ${PLACEMENT_LABELS[appState.placement]}.`,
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

  // Smooth hover dependency highlighting without full DOM teardown
  document.addEventListener("mouseover", (e) => {
    if (
      uiState.onboarding.active ||
      uiState.activeView !== "roadmap" ||
      uiState.selectedCourseId
    ) {
      return;
    }
    const card = e.target.closest("[data-course-card]");
    const nextHoverId = card ? card.dataset.courseCard : null;
    if (nextHoverId !== uiState.hoveredCourseId) {
      uiState.hoveredCourseId = nextHoverId;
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
  });

  document.addEventListener("mouseleave", () => {
    if (
      !uiState.onboarding.active &&
      uiState.activeView === "roadmap" &&
      uiState.hoveredCourseId &&
      !uiState.selectedCourseId
    ) {
      uiState.hoveredCourseId = null;
      const sequence = getActiveSequence();
      const configState = getActiveConfigState();
      syncRoadmapFocusDOM({
        sequence,
        configState,
        focusCourseId: null,
        searchQuery: uiState.searchQuery,
      });
      drawRoadmapConnectors({
        sequence,
        focusCourseId: null,
        showAllLines: uiState.showAllLines,
        showSoftLines: true,
      });
    }
  });

  document.addEventListener("change", (e) => {
    const target = e.target;
    const action = target.dataset?.action;

    if (action === "toggle-course") {
      handleToggleCourse(target.dataset.courseId, target.checked);
      return;
    }

    if (action === "select-placement-dropdown") {
      const nextPlacement = normalizePlacementCombination(target.value);
      if (nextPlacement && nextPlacement !== appState.placement) {
        appState.placement = nextPlacement;
        uiState.selectedCourseId = null;
        uiState.hoveredCourseId = null;
        uiState.detailModalOpen = false;
        saveAppState(appState);
        renderApp();
        showToast(
          `Placement updated: ${appState.major} · ${PLACEMENT_LABELS[nextPlacement]}`,
        );
      }
      return;
    }

    if (action === "filter-state") {
      uiState.stateFilter = target.value;
      renderApp();
      return;
    }

    if (action === "toggle-waive") {
      const courseId = target.dataset.courseId;
      const configState = getActiveConfigState();
      if (target.checked) {
        configState.waived[courseId] = true;
        delete configState.done[courseId];
      } else {
        delete configState.waived[courseId];
      }
      saveAppState(appState);
      renderApp();
      showToast(
        `${courseId} ${target.checked ? "waived" : "restored as required"}.`,
      );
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

    if (action === "edit-student-name") {
      appState.studentName = target.value;
      saveAppState(appState);
      renderHeader(getActiveSequence());
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (uiState.resetDialogOpen) {
        uiState.resetDialogOpen = false;
        renderApp();
        return;
      }
      if (uiState.detailModalOpen) {
        uiState.detailModalOpen = false;
        renderApp();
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
