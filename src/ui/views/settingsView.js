import {
  MAJOR_LIST,
  PLACEMENT_COMBINATIONS,
  PLACEMENT_LABELS,
  getPlacementsForMajor,
  majorUsesPlacementChoice,
} from "../../data/constants.js";
import { getProgramMeta } from "../../data/sequenceService.js";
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

const EEE_CURRICULUM_NOTES = [
  {
    affected: "BSEEE V3 Program Flow (12 Semesters, 46 Nodes)",
    resolutionPolicy:
      "Follows the official Version V3 recommended course sequence across 12 semesters. Semester 3 (RS) is the Residential Semester, and Semester 8 tracks both split cell courses (EEE 382 and EEE 383) as separate nodes.",
  },
  {
    affected: "Unprinted Credits, Titles & Prerequisites",
    resolutionPolicy:
      "The BSEEE V3 program flow sheet prints no numeric course credits, full course titles, or prerequisite arrows. All 46 EEE nodes retain unverified credit status (credits: null) and zero enforced prerequisites rather than inventing unprinted values.",
  },
  {
    affected: "Lab Pairs, GED Slots, Program Electives & EEE 499",
    resolutionPolicy:
      "Theory + lab pairs (including verbatim PHY111IL and EEE 103IL lab suffixes) are tracked as single nodes. Editable slots cover 4 GED electives (Art/Humanities, Social Science, ECST, and Open Elective) plus Program Elective I–IV, while Thesis/Project spans EEE 499P [Semester 1], EEE 499D [Semester 2], and EEE 499C [Semester 3].",
  },
];

export function renderSettingsView({
  appState,
  sequence,
  configState,
}) {
  const isDark = appState.theme === "dark";
  const usesPlacement = majorUsesPlacementChoice(appState.major);

  const majorCardsHtml = MAJOR_LIST.map((m) => {
    const active = appState.major === m;
    const meta = getProgramMeta(m);
    const majorTitle = meta?.settingsTitle || meta?.title || m;
    const majorDesc = meta?.settingsSummary || meta?.summary || "";
    return `
      <button type="button" data-action="set-major" data-major="${m}"
        class="text-left p-4 rounded-xl border transition-all cursor-pointer ${
          active
            ? "border-2 border-[#2563EB] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E293B] ring-2 ring-[#2563EB]/20 dark:ring-[#60A5FA]/20"
            : "border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] hover:border-[#2563EB]/60 dark:hover:border-[#60A5FA]/60"
        }">
        <div class="flex items-center justify-between gap-2">
          <span class="font-heading font-semibold text-base text-[#172B4D] dark:text-[#F1F5F9]">
            ${escapeHtml(majorTitle)}
          </span>
          ${
            active
              ? `<span class="text-[13px] font-semibold text-[#2563EB] dark:text-[#60A5FA] shrink-0">Active</span>`
              : ""
          }
        </div>
        <p class="text-sm text-[#475569] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
          ${escapeHtml(majorDesc)}
        </p>
      </button>
    `;
  }).join("");

  const placementCardsHtml = usesPlacement
    ? getPlacementsForMajor(appState.major)
        .map((p) => {
          const active = appState.placement === p;
          const desc = PLACEMENT_DESCRIPTIONS[p] || "";
          return `
      <button type="button" data-action="set-placement" data-placement="${p}"
        class="text-left p-4 rounded-xl border transition-all cursor-pointer ${
          active
            ? "border-2 border-[#2563EB] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E293B] ring-2 ring-[#2563EB]/20 dark:ring-[#60A5FA]/20"
            : "border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] hover:border-[#2563EB]/60 dark:hover:border-[#60A5FA]/60"
        }">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-[15px] font-semibold text-[#172B4D] dark:text-[#F1F5F9]">${escapeHtml(PLACEMENT_LABELS[p])}</span>
          ${
            active
              ? `<span class="text-[13px] font-semibold text-[#2563EB] dark:text-[#60A5FA]">Selected</span>`
              : ""
          }
        </div>
        <p class="text-sm text-[#475569] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
          ${escapeHtml(desc)}
        </p>
      </button>
    `;
        })
        .join("")
    : "";

  const showLegacyWaivers =
    usesPlacement &&
    appState.placement === PLACEMENT_COMBINATIONS.ENG091_MAT092;

  const curriculumNotes = usesPlacement
    ? KNOWN_ACADEMIC_CONFLICTS
    : EEE_CURRICULUM_NOTES;

  return `
    <div class="max-w-4xl space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="font-heading text-[26px] sm:text-[32px] font-bold tracking-[-0.02em] leading-tight text-[#172B4D] dark:text-[#F1F5F9]">
            Profile &amp; Academic Settings
          </h1>
          <p class="text-[15px] sm:text-base text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
            Configure your degree program${usesPlacement ? ", admission placement combination," : ","} and saved progress data.
          </p>
        </div>
        <button type="button" data-action="launch-onboarding"
          class="ui-btn-secondary min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap self-start sm:self-auto cursor-pointer">
          ${icon("graduation", "w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]")}
          <span>Re-run Setup Wizard</span>
        </button>
      </div>

      <!-- Profile & Display -->
      <section class="ui-surface p-5 sm:p-6 space-y-4">
        <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#172B4D] dark:text-[#F1F5F9]">
          Student Profile &amp; Appearance
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label for="studentNameInput" class="block text-[13px] font-medium text-[#334155] dark:text-[#CBD5E1] mb-1.5">
              Display Name (Optional, stored locally)
            </label>
            <input type="text" id="studentNameInput" data-action="edit-student-name"
              value="${escapeHtml(appState.studentName)}"
              placeholder="e.g. Ayesha Rahman"
              class="ui-input min-h-[44px] w-full px-3.5 py-2 text-[15px] rounded-lg" />
          </div>
          <div class="flex items-center justify-between px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F5F7FB] dark:bg-[#1E293B]">
            <div>
              <span class="block text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">Color Theme</span>
              <span class="block text-xs text-[#64748B] dark:text-[#94A3B8]">${isDark ? "Dark Mode Active" : "Light Mode Active"}</span>
            </div>
            <button type="button" data-action="toggle-theme"
              class="ui-btn-secondary min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg cursor-pointer">
              ${icon(isDark ? "sun" : "moon", "w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]")}
              <span>${isDark ? "Switch to Light" : "Switch to Dark"}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Program Selection -->
      <section class="ui-surface p-5 sm:p-6 space-y-3.5">
        <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#172B4D] dark:text-[#F1F5F9]">
          Degree Program
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          ${majorCardsHtml}
        </div>
      </section>

      ${
        usesPlacement
          ? `<!-- Placement Combination -->
             <section class="ui-surface p-5 sm:p-6 space-y-3.5">
               <div>
                 <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#172B4D] dark:text-[#F1F5F9]">
                   First-Semester Placement Combination
                 </h2>
                 <p class="text-sm sm:text-[15px] text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
                   Each combination preserves its exact curriculum order and prerequisites. Progress is saved separately per configuration.
                 </p>
               </div>
               <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                 ${placementCardsHtml}
               </div>
             </section>`
          : ""
      }

      ${
        showLegacyWaivers
          ? `<section class="ui-surface p-5 sm:p-6 space-y-3.5">
              <div>
                <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#172B4D] dark:text-[#F1F5F9]">
                  Foundation Course Waivers (ENG091 + MAT092 Track)
                </h2>
                <p class="text-sm sm:text-[15px] text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
                  If you placed out of MAT092 or ENG091 without switching tracks, you can waive them here so dependent courses unlock directly.
                </p>
              </div>
              <div class="flex flex-wrap gap-5">
                <label class="min-h-[44px] inline-flex items-center gap-2.5 text-[15px] text-[#172B4D] dark:text-[#F1F5F9] cursor-pointer">
                  <input type="checkbox" data-action="toggle-waive" data-course-id="MAT092"
                    ${configState.waived?.MAT092 ? "checked" : ""}
                    class="w-4 h-4 rounded accent-[#2563EB] dark:accent-[#60A5FA] cursor-pointer" />
                  <span>Waive MAT092 (unlocks MAT110)</span>
                </label>
                <label class="min-h-[44px] inline-flex items-center gap-2.5 text-[15px] text-[#172B4D] dark:text-[#F1F5F9] cursor-pointer">
                  <input type="checkbox" data-action="toggle-waive" data-course-id="ENG091"
                    ${configState.waived?.ENG091 ? "checked" : ""}
                    class="w-4 h-4 rounded accent-[#2563EB] dark:accent-[#60A5FA] cursor-pointer" />
                  <span>Waive ENG091 (unlocks ENG101)</span>
                </label>
              </div>
            </section>`
          : ""
      }

      <!-- Data Management -->
      <section class="ui-surface p-5 sm:p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div class="space-y-1.5">
            <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#172B4D] dark:text-[#F1F5F9]">
              Data &amp; Progress Management
            </h2>
            <p class="text-sm sm:text-[15px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
              ${
                usesPlacement
                  ? `Active configuration: <span class="font-mono font-semibold text-[#2563EB] dark:text-[#60A5FA]">${escapeHtml(sequence.key)}</span>.`
                  : `Active program: <span class="font-mono font-semibold text-[#2563EB] dark:text-[#60A5FA]">${escapeHtml(sequence.major)} (${escapeHtml(sequence.totalSemesters)} Semesters)</span>.`
              } All changes auto-save in your browser.
            </p>
            <p class="text-[13px] sm:text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed max-w-2xl">
              Browser LocalStorage is isolated per domain, so Export JSON and Import JSON let you back up your full progress or transfer it between domains (for example, from an older <span class="font-mono">github.io</span> site to this Vercel site or a future custom domain).
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 shrink-0">
            <button type="button" data-action="export-progress"
              class="ui-btn-secondary min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer">
              ${icon("download", "w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]")}
              <span>Export JSON</span>
            </button>
            <button type="button" data-action="trigger-import-json"
              class="ui-btn-secondary min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer">
              ${icon("upload", "w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]")}
              <span>Import JSON</span>
            </button>
            <input type="file" id="importProgressInput" data-action="import-progress-file"
              accept=".json,application/json" class="sr-only" aria-label="Import progress JSON file" />
            <button type="button" data-action="open-reset-dialog"
              class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#DC2626]/35 dark:border-[#F87171]/40 text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#DC2626]/8 dark:hover:bg-[#DC2626]/15 whitespace-nowrap cursor-pointer transition-colors">
              ${icon("rotateCcw", "w-4 h-4")}
              <span>Reset Current Track</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Academic Source Policies -->
      <section class="ui-surface p-5 sm:p-6 space-y-3.5">
        <h2 class="font-heading text-lg sm:text-xl font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
          Verified Curriculum Notes
        </h2>
        <div class="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
          ${curriculumNotes.map(
            (c) => `
            <div class="py-3 first:pt-0 last:pb-0">
              <div class="font-mono text-[13px] sm:text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">${escapeHtml(c.affected)}</div>
              <p class="text-sm text-[#475569] dark:text-[#94A3B8] mt-1 leading-relaxed">${escapeHtml(c.resolutionPolicy)}</p>
            </div>
          `,
          ).join("")}
        </div>
      </section>
    </div>
  `;
}
