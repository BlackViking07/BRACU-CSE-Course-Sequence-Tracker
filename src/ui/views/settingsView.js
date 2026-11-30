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
}) {
  const majorCardsHtml = MAJOR_LIST.map((m) => {
    const active = appState.major === m;
    const isCs = m === "CS";
    return `
      <button type="button" data-action="set-major" data-major="${m}"
        class="text-left p-4 rounded-lg border transition-colors cursor-pointer ${
          active
            ? "border-2 border-[#00529B] bg-sky-50/45 ring-1 ring-[#0EA5E9]/25 dark:border dark:ring-0 dark:border-blue-400 dark:bg-blue-950/40"
            : "border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0EA5E9]/70 dark:hover:border-slate-700"
        }">
        <div class="flex items-center justify-between gap-2">
          <span class="font-heading font-semibold text-base text-[#0F172A] dark:text-white">
            ${isCs ? "B.Sc. in Computer Science (CS)" : "B.Sc. in Computer Science & Engineering (CSE)"}
          </span>
          ${
            active
              ? `<span class="text-[13px] font-semibold text-[#00529B] dark:text-blue-400">Active</span>`
              : ""
          }
        </div>
        <p class="text-sm text-[#334155] dark:text-slate-400 mt-1.5 leading-relaxed">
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
        class="text-left p-4 rounded-lg border transition-colors cursor-pointer ${
          active
            ? "border-2 border-[#00529B] bg-sky-50/45 ring-1 ring-[#0EA5E9]/25 dark:border dark:ring-0 dark:border-blue-400 dark:bg-blue-950/40"
            : "border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0EA5E9]/70 dark:hover:border-slate-700"
        }">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-[15px] font-semibold text-[#0F172A] dark:text-white">${escapeHtml(PLACEMENT_LABELS[p])}</span>
          ${
            active
              ? `<span class="text-[13px] font-semibold text-[#00529B] dark:text-blue-400">Selected</span>`
              : ""
          }
        </div>
        <p class="text-sm text-[#334155] dark:text-slate-400 mt-1.5 leading-relaxed">
          ${escapeHtml(PLACEMENT_DESCRIPTIONS[p])}
        </p>
      </button>
    `;
  }).join("");

  const showLegacyWaivers = appState.placement === PLACEMENT_COMBINATIONS.ENG091_MAT092;

  return `
    <div class="max-w-4xl space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="font-heading text-[26px] sm:text-[32px] font-bold tracking-[-0.02em] leading-tight text-[#0F172A] dark:text-white">
            Profile &amp; Academic Settings
          </h1>
          <p class="text-[15px] sm:text-base text-[#334155] dark:text-slate-400 mt-1 leading-relaxed">
            Configure your degree program, admission placement combination, and saved progress data.
          </p>
        </div>
        <button type="button" data-action="launch-onboarding"
          class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] hover:border-[#00529B] dark:hover:bg-slate-800 whitespace-nowrap self-start sm:self-auto cursor-pointer transition-colors">
          ${icon("graduation", "w-4 h-4 text-[#00529B] dark:text-blue-400")}
          <span>Re-run Setup Wizard</span>
        </button>
      </div>

      <!-- Profile & Display -->
      <section class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-4">
        <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
          Student Profile &amp; Appearance
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label for="studentNameInput" class="block text-[13px] font-medium text-[#334155] dark:text-slate-300 mb-1.5">
              Display Name (Optional, stored locally)
            </label>
            <input type="text" id="studentNameInput" data-action="edit-student-name"
              value="${escapeHtml(appState.studentName)}"
              placeholder="e.g. Ayesha Rahman"
              class="min-h-[44px] w-full px-3.5 py-2 text-[15px] rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:border-[#0EA5E9] dark:focus:border-blue-400" />
          </div>
          <div class="flex items-center justify-between px-3.5 py-2 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40">
            <span class="text-[15px] font-medium text-[#0F172A] dark:text-slate-200">Color Theme</span>
            <button type="button" data-action="toggle-theme"
              class="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-600 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 hover:border-[#00529B] cursor-pointer transition-colors">
              ${icon(appState.theme === "dark" ? "sun" : "moon", "w-4 h-4 text-[#00529B] dark:text-slate-200")}
              <span>${appState.theme === "dark" ? "Switch to Light" : "Switch to Dark"}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Program Selection -->
      <section class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-3.5">
        <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
          Degree Program
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          ${majorCardsHtml}
        </div>
      </section>

      <!-- Placement Combination -->
      <section class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-3.5">
        <div>
          <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
            First-Semester Placement Combination
          </h2>
          <p class="text-sm sm:text-[15px] text-[#475569] dark:text-slate-400 mt-1 leading-relaxed">
            Each combination preserves its exact curriculum order and prerequisites. Progress is saved separately per configuration.
          </p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          ${placementCardsHtml}
        </div>
      </section>

      ${
        showLegacyWaivers
          ? `<section class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-3.5">
              <div>
                <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
                  Foundation Course Waivers (ENG091 + MAT092 Track)
                </h2>
                <p class="text-sm sm:text-[15px] text-[#475569] dark:text-slate-400 mt-1 leading-relaxed">
                  If you placed out of MAT092 or ENG091 without switching tracks, you can waive them here so dependent courses unlock directly.
                </p>
              </div>
              <div class="flex flex-wrap gap-5">
                <label class="min-h-[44px] inline-flex items-center gap-2.5 text-[15px] text-[#0F172A] dark:text-slate-200 cursor-pointer">
                  <input type="checkbox" data-action="toggle-waive" data-course-id="MAT092"
                    ${configState.waived?.MAT092 ? "checked" : ""}
                    class="w-4 h-4 rounded accent-[#00529B] dark:accent-blue-500 cursor-pointer" />
                  <span>Waive MAT092 (unlocks MAT110)</span>
                </label>
                <label class="min-h-[44px] inline-flex items-center gap-2.5 text-[15px] text-[#0F172A] dark:text-slate-200 cursor-pointer">
                  <input type="checkbox" data-action="toggle-waive" data-course-id="ENG091"
                    ${configState.waived?.ENG091 ? "checked" : ""}
                    class="w-4 h-4 rounded accent-[#00529B] dark:accent-blue-500 cursor-pointer" />
                  <span>Waive ENG091 (unlocks ENG101)</span>
                </label>
              </div>
            </section>`
          : ""
      }

      <!-- Data Management -->
      <section class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div class="space-y-1.5">
            <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
              Data &amp; Progress Management
            </h2>
            <p class="text-sm sm:text-[15px] text-[#475569] dark:text-slate-400 leading-relaxed">
              Active configuration: <span class="font-mono font-medium text-[#0F172A] dark:text-slate-200">${escapeHtml(sequence.key)}</span>. All changes auto-save in your browser.
            </p>
            <p class="text-[13px] sm:text-sm text-[#334155] dark:text-slate-400 leading-relaxed max-w-2xl">
              Browser LocalStorage is isolated per domain, so Export JSON and Import JSON let you back up your full progress or transfer it between domains (for example, from an older <span class="font-mono">github.io</span> site to this Vercel site or a future custom domain).
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 shrink-0">
            <button type="button" data-action="export-progress"
              class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] hover:border-[#00529B] dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer transition-colors">
              ${icon("download", "w-4 h-4 text-[#00529B] dark:text-slate-200")}
              <span>Export JSON</span>
            </button>
            <button type="button" data-action="trigger-import-json"
              class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] hover:border-[#00529B] dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer transition-colors">
              ${icon("upload", "w-4 h-4 text-[#00529B] dark:text-slate-200")}
              <span>Import JSON</span>
            </button>
            <input type="file" id="importProgressInput" data-action="import-progress-file"
              accept=".json,application/json" class="sr-only" aria-label="Import progress JSON file" />
            <button type="button" data-action="open-reset-dialog"
              class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap cursor-pointer">
              ${icon("rotateCcw", "w-4 h-4")}
              <span>Reset Current Track</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Academic Source Policies -->
      <section class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-3.5">
        <h2 class="font-heading text-lg sm:text-xl font-semibold text-[#0F172A] dark:text-white">
          Verified Curriculum Notes
        </h2>
        <div class="divide-y divide-[#E2E8F0] dark:divide-slate-800">
          ${KNOWN_ACADEMIC_CONFLICTS.map(
            (c) => `
            <div class="py-3 first:pt-0 last:pb-0">
              <div class="font-mono text-[13px] sm:text-sm font-medium text-[#0F172A] dark:text-slate-200">${escapeHtml(c.affected)}</div>
              <p class="text-sm text-[#334155] dark:text-slate-400 mt-1 leading-relaxed">${escapeHtml(c.resolutionPolicy)}</p>
            </div>
          `,
          ).join("")}
        </div>
      </section>
    </div>
  `;
}
