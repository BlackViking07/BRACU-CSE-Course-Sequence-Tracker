import {
  MAJOR_LIST,
  PLACEMENT_LABELS,
  getPlacementsForMajor,
  majorUsesPlacementChoice,
} from "../../data/constants.js";
import { getProgramMeta } from "../../data/sequenceService.js";
import { icon } from "../icons.js";
import {
  computeSequenceMetrics,
  getCourseDisplayCode,
  getCategoryMeta,
} from "../courseHelpers.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderDashboardView({
  appState,
  sequence,
  configState,
}) {
  const metrics = computeSequenceMetrics(sequence, configState);
  const greetingName = appState.studentName.trim()
    ? `, ${escapeHtml(appState.studentName.trim())}`
    : "";

  const usesPlacement = majorUsesPlacementChoice(appState.major);
  const hasPrereqEdges = sequence.hasPrerequisites !== false;

  const majorOptionsHtml = MAJOR_LIST.map((m) => {
    const active = m === appState.major;
    const meta = getProgramMeta(m);
    const label = meta ? `${m} (${meta.totalSemesters} Semesters)` : m;
    return `<button type="button" data-action="set-major" data-major="${m}" class="px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
      active
        ? "bg-[#0f2447] text-white border-[#0f2447] dark:bg-blue-600 dark:border-blue-600"
        : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800"
    }">${escapeHtml(label)}</button>`;
  }).join("");

  const placementOptionsHtml = usesPlacement
    ? getPlacementsForMajor(appState.major)
        .map((p) => {
          const active = p === appState.placement;
          return `<button type="button" data-action="set-placement" data-placement="${p}" class="px-3 py-2 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
            active
              ? "bg-blue-50 text-blue-800 border-blue-600 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-400"
              : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800"
          }">${escapeHtml(PLACEMENT_LABELS[p])}</button>`;
        })
        .join("")
    : "";

  const semesterRowsHtml = metrics.semesters
    .map((sem) => {
      const statusLabel =
        sem.done === sem.total && sem.total > 0
          ? "Complete"
          : sem.done > 0
            ? "In Progress"
            : sem.readyCount > 0
              ? "Ready"
              : "Upcoming";

      const statusClass =
        sem.done === sem.total && sem.total > 0
          ? "text-emerald-700 dark:text-emerald-400"
          : sem.done > 0
            ? "text-blue-700 dark:text-blue-400"
            : sem.readyCount > 0
              ? "text-sky-700 dark:text-sky-400"
              : "text-slate-500 dark:text-slate-400";

      return `
        <button type="button" data-action="jump-semester" data-sem="${escapeHtml(sem.sem)}"
          class="w-full text-left px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors border-b border-slate-200 dark:border-slate-800 last:border-b-0 cursor-pointer">
          <div class="flex items-center justify-between sm:w-44 shrink-0">
            <span class="font-semibold text-sm text-slate-900 dark:text-slate-100 tabular-nums">
              Semester ${escapeHtml(sem.sem)}
            </span>
            <span class="sm:hidden text-xs font-medium ${statusClass}">${statusLabel}</span>
          </div>

          <div class="flex-1 min-w-0">
            <div class="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
              <div class="h-full bg-[#0f2447] dark:bg-blue-500 transition-all duration-300" style="width: ${sem.pct}%"></div>
            </div>
          </div>

          <div class="flex items-center justify-between sm:justify-end gap-4 sm:w-52 shrink-0 text-xs">
            <span class="font-mono tabular-nums text-slate-700 dark:text-slate-300">${sem.done} / ${sem.total} items</span>
            <span class="hidden sm:inline font-medium w-20 text-right ${statusClass}">${statusLabel}</span>
            <span class="text-slate-400 dark:text-slate-500">${icon("chevronRight", "w-4 h-4")}</span>
          </div>
        </button>`;
    })
    .join("");

  const readyPreviewHtml =
    metrics.readyNow.length === 0
      ? `<div class="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
           ${
             hasPrereqEdges
               ? "All prerequisite-unlocked courses in this configuration are completed."
               : "All courses in this curriculum sequence are marked completed."
           }
         </div>`
      : `<div class="divide-y divide-slate-200 dark:divide-slate-800">
          ${metrics.readyNow
            .slice(0, 6)
            .map((course) => {
              const cat = getCategoryMeta(course.cat);
              const display = getCourseDisplayCode(course, configState.text);
              return `
                <div class="px-4 py-3 flex items-center justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-mono font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">${escapeHtml(display)}</span>
                      <span class="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">Sem ${escapeHtml(course.semester)}</span>
                    </div>
                    <div class="text-xs ${cat.accentText} mt-0.5">${escapeHtml(cat.label)}</div>
                  </div>
                  <button type="button" data-action="inspect-from-dashboard" data-course-id="${escapeHtml(course.id)}"
                    class="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer">
                    View in Sequence
                  </button>
                </div>`;
            })
            .join("")}
         </div>`;

  return `
    <div class="space-y-6">
      <!-- Welcome Banner -->
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div class="space-y-1.5">
            <div class="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              BRAC University · ${escapeHtml(sequence.programMeta?.department || "School of Engineering")}
            </div>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back${greetingName}
            </h1>
            <p class="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Track your semester-by-semester progress for <span class="font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(sequence.programTitle)}</span>${
                usesPlacement
                  ? ` with <span class="font-mono font-medium text-slate-800 dark:text-slate-200">${escapeHtml(sequence.label)}</span> placement`
                  : ""
              }.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 shrink-0">
            <button type="button" data-action="navigate" data-view="sequence"
              class="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#0f2447] text-white hover:bg-[#17366a] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap cursor-pointer">
              ${icon("sequence", "w-4 h-4")}
              <span>Open Course Sequence</span>
            </button>
            <button type="button" data-action="navigate" data-view="progress"
              class="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer">
              ${icon("progress", "w-4 h-4")}
              <span>Detailed Progress</span>
            </button>
          </div>
        </div>

        <!-- Program & Placement Quick Configuration -->
        <div class="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 ${usesPlacement ? "lg:grid-cols-2" : ""} gap-5">
          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Selected Program
            </div>
            <div class="flex flex-wrap gap-2">
              ${majorOptionsHtml}
            </div>
          </div>
          ${
            usesPlacement
              ? `<div>
                   <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                     Placement Combination (ENG + MAT)
                   </div>
                   <div class="flex flex-wrap gap-2">
                     ${placementOptionsHtml}
                   </div>
                 </div>`
              : ""
          }
        </div>
      </section>

      <!-- KPI Overview Row (Single-elevation flat cards with tabular numerals) -->
      <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Overall Progress</span>
            ${icon("graduation", "w-4 h-4 text-blue-600 dark:text-blue-400")}
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">${metrics.pct}%</span>
            <span class="text-xs text-slate-500 dark:text-slate-400">${metrics.completedCount} of ${metrics.totalTrackable} courses</span>
          </div>
          <div class="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
            <div class="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300" style="width: ${metrics.pct}%"></div>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Completed Courses</span>
            ${icon("checkCircle", "w-4 h-4 text-emerald-600 dark:text-emerald-400")}
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-3xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">${metrics.completedCount}</span>
            <span class="text-xs text-slate-500 dark:text-slate-400">marked done</span>
          </div>
          <div class="mt-2 text-xs text-slate-500 dark:text-slate-400">
            ${metrics.completedNodes} of ${metrics.totalNodes} sequence nodes incl. milestones
          </div>
        </div>

        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Remaining Courses</span>
            ${icon("sequence", "w-4 h-4 text-amber-600 dark:text-amber-400")}
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">${metrics.remainingCount}</span>
            <span class="text-xs text-slate-500 dark:text-slate-400">left to complete</span>
          </div>
          <div class="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Across ${sequence.totalSemesters} planned semesters
          </div>
        </div>

        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>${hasPrereqEdges ? "Unlocked &amp; Ready" : "Available Now"}</span>
            ${icon("unlock", "w-4 h-4 text-blue-600 dark:text-blue-400")}
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-3xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400">${metrics.readyNow.length}</span>
            <span class="text-xs text-slate-500 dark:text-slate-400">available now</span>
          </div>
          <div class="mt-2 text-xs text-slate-500 dark:text-slate-400">
            ${hasPrereqEdges ? "Hard prerequisites satisfied" : "Available in curriculum"}
          </div>
        </div>
      </section>

      <!-- Main Two-Column Overview -->
      <section class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Semester Progress Overview -->
        <div class="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-bold text-slate-900 dark:text-white">Semester Progress Overview</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Select any semester to inspect or update its courses</p>
            </div>
            <span class="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">${sequence.totalSemesters} Semesters</span>
          </div>
          <div>
            ${semesterRowsHtml}
          </div>
        </div>

        <!-- Ready to Take Next -->
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
          <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-bold text-slate-900 dark:text-white">Ready to Take</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${
                hasPrereqEdges
                  ? "Courses with all HP requirements met"
                  : "Courses from your curriculum not yet completed"
              }</p>
            </div>
            <span class="text-xs font-mono tabular-nums text-blue-700 dark:text-blue-400 font-semibold">${metrics.readyNow.length}</span>
          </div>
          <div class="flex-1">
            ${readyPreviewHtml}
          </div>
          <div class="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <button type="button" data-action="filter-ready-sequence"
              class="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer">
              <span>Filter ready courses in Sequence</span>
              ${icon("arrowRight", "w-3.5 h-3.5")}
            </button>
          </div>
        </div>
      </section>
    </div>
  `;
}
