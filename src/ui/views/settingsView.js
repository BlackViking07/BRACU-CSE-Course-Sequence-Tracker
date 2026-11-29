import {
  MAJOR_LIST,
  PLACEMENT_COMBINATIONS,
  PLACEMENT_LABELS,
  PLACEMENT_LIST,
} from "../../data/constants.js";
import { KNOWN_ACADEMIC_CONFLICTS } from "../../data/validateAcademicData.js";
import { icon } from "../icons.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PLACEMENT_DESCRIPTIONS = {
  [PLACEMENT_COMBINATIONS.ENG091_MAT092]:
    "Requires both non-credit foundation courses (ENG091 and MAT092) in Semester 1.",
  [PLACEMENT_COMBINATIONS.ENG091_MAT110]:
    "Placed directly into MAT110; requires non-credit ENG091 in Semester 1.",
  [PLACEMENT_COMBINATIONS.ENG101_MAT092]:
    "Placed directly into ENG101; requires non-credit MAT092 in Semester 1.",
  [PLACEMENT_COMBINATIONS.ENG101_MAT110]:
    "Placed out of both ENG091 and MAT092; begins directly with ENG101 + MAT110.",
  [PLACEMENT_COMBINATIONS.ENG102_MAT092]:
    "Placed directly into ENG102; requires non-credit MAT092 in Semester 1.",
  [PLACEMENT_COMBINATIONS.ENG102_MAT110]:
    "Placed directly into ENG102 and MAT110; waives both non-credit foundations.",
};

export function renderSettingsView({
  appState,
  sequence,
  configState,
  uiState,
}) {
  const majorCardsHtml = MAJOR_LIST.map((m) => {
    const active = appState.major === m;
    const isCs = m === "CS";
    return `
      <button type="button" data-action="set-major" data-major="${m}"
        class="text-left p-4 rounded-lg border transition-colors cursor-pointer ${
          active
            ? "border-blue-600 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/40"
            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
        }">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold text-sm text-slate-900 dark:text-white">
            ${isCs ? "B.Sc. in Computer Science (CS)" : "B.Sc. in Computer Science & Engineering (CSE)"}
          </span>
          ${
            active
              ? `<span class="text-xs font-semibold text-blue-700 dark:text-blue-400">Active</span>`
              : ""
          }
        </div>
        <p class="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
          ${
            isCs
              ? "11 Semesters · 7 Program Electives · Software & theoretical focus (MAT215 before MAT216)."
              : "12 Semesters · 2 Program Electives · Includes hardware & systems courses (CSE250–CSE490)."
          }
        </p>
      </button>
    `;
  }).join("");

  const placementCardsHtml = PLACEMENT_LIST.map((p) => {
    const active = appState.placement === p;
    return `
      <button type="button" data-action="set-placement" data-placement="${p}"
        class="text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
          active
            ? "border-blue-600 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/40"
            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
        }">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-sm font-bold text-slate-900 dark:text-white">${escapeHtml(PLACEMENT_LABELS[p])}</span>
          ${
            active
              ? `<span class="text-xs font-semibold text-blue-700 dark:text-blue-400">Selected</span>`
              : ""
          }
        </div>
        <p class="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
          ${escapeHtml(PLACEMENT_DESCRIPTIONS[p])}
        </p>
      </button>
    `;
  }).join("");

  const showLegacyWaivers = appState.placement === PLACEMENT_COMBINATIONS.ENG091_MAT092;

  return `
    <div class="max-w-4xl space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Profile &amp; Academic Settings</h1>
          <p class="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Configure your degree program, admission placement combination, and saved progress data.
          </p>
        </div>
        <button type="button" data-action="launch-onboarding"
          class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start sm:self-auto cursor-pointer">
          ${icon("graduation", "w-4 h-4")}
          <span>Re-run Setup Wizard</span>
        </button>
      </div>

      <!-- Profile & Display -->
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
        <h2 class="text-base font-bold text-slate-900 dark:text-white">Student Profile &amp; Appearance</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label for="studentNameInput" class="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Display Name (Optional, stored locally)
            </label>
            <input type="text" id="studentNameInput" data-action="edit-student-name"
              value="${escapeHtml(appState.studentName)}"
              placeholder="e.g. Ayesha Rahman"
              class="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400" />
          </div>
          <div class="flex items-center justify-between p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <span class="text-sm font-medium text-slate-700 dark:text-slate-200">Color Theme</span>
            <button type="button" data-action="toggle-theme"
              class="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 cursor-pointer">
              ${icon(appState.theme === "dark" ? "sun" : "moon", "w-3.5 h-3.5")}
              <span>${appState.theme === "dark" ? "Switch to Light" : "Switch to Dark"}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Program Selection -->
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
        <h2 class="text-base font-bold text-slate-900 dark:text-white">Degree Program</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${majorCardsHtml}
        </div>
      </section>

      <!-- Placement Combination -->
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white">First-Semester Placement Combination</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Each combination preserves its exact curriculum order and prerequisites. Progress is saved separately per configuration.
          </p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${placementCardsHtml}
        </div>
      </section>

      ${
        showLegacyWaivers
          ? `<section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
              <div>
                <h2 class="text-base font-bold text-slate-900 dark:text-white">Foundation Course Waivers (ENG091 + MAT092 Track)</h2>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  If you placed out of MAT092 or ENG091 without switching tracks, you can waive them here so dependent courses unlock directly.
                </p>
              </div>
              <div class="flex flex-wrap gap-4">
                <label class="inline-flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input type="checkbox" data-action="toggle-waive" data-course-id="MAT092"
                    ${configState.waived?.MAT092 ? "checked" : ""}
                    class="w-4 h-4 rounded accent-blue-600 cursor-pointer" />
                  <span>Waive MAT092 (unlocks MAT110)</span>
                </label>
                <label class="inline-flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input type="checkbox" data-action="toggle-waive" data-course-id="ENG091"
                    ${configState.waived?.ENG091 ? "checked" : ""}
                    class="w-4 h-4 rounded accent-blue-600 cursor-pointer" />
                  <span>Waive ENG091 (unlocks ENG101)</span>
                </label>
              </div>
            </section>`
          : ""
      }

      <!-- Data Management -->
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-slate-900 dark:text-white">Data &amp; Progress Management</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Active configuration: <span class="font-mono font-semibold">${escapeHtml(sequence.key)}</span>. All changes auto-save in your browser.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" data-action="export-progress"
              class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer">
              ${icon("download", "w-3.5 h-3.5")}
              <span>Export JSON</span>
            </button>
            <button type="button" data-action="open-reset-dialog"
              class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap cursor-pointer">
              ${icon("rotateCcw", "w-3.5 h-3.5")}
              <span>Reset Current Track</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Academic Source Policies -->
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
        <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Verified Curriculum Notes</h2>
        <div class="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
          ${KNOWN_ACADEMIC_CONFLICTS.map(
            (c) => `
            <div class="py-2.5 first:pt-0 last:pb-0">
              <div class="font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(c.affected)}</div>
              <p class="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">${escapeHtml(c.resolutionPolicy)}</p>
            </div>
          `,
          ).join("")}
        </div>
      </section>
    </div>
  `;
}
