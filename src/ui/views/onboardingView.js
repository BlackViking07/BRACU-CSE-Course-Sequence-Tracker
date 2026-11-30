import {
  MAJORS,
  PLACEMENT_COMBINATIONS,
  PLACEMENT_LABELS,
  PLACEMENT_LIST,
} from "../../data/constants.js";
import { icon } from "../icons.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const MAJOR_OPTIONS = [
  {
    id: MAJORS.CS,
    code: "CS",
    title: "Computer Science (CS)",
    summary:
      "11 Semesters · 7 Program Electives. Focuses on algorithms, software systems, theory, and mathematical modeling.",
  },
  {
    id: MAJORS.CSE,
    code: "CSE",
    title: "Computer Science and Engineering (CSE)",
    summary:
      "12 Semesters · 2 Program Electives. Combines software engineering with hardware, digital logic, circuits, and embedded systems.",
  },
];

const PLACEMENT_OPTIONS_META = {
  [PLACEMENT_COMBINATIONS.ENG091_MAT092]: {
    title: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG091_MAT092],
    desc: "Includes both non-credit foundation courses (ENG091 and MAT092) in Semester 1.",
  },
  [PLACEMENT_COMBINATIONS.ENG091_MAT110]: {
    title: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG091_MAT110],
    desc: "Placed into MAT110; takes non-credit ENG091 in Semester 1.",
  },
  [PLACEMENT_COMBINATIONS.ENG101_MAT092]: {
    title: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG101_MAT092],
    desc: "Placed into ENG101; takes non-credit MAT092 in Semester 1.",
  },
  [PLACEMENT_COMBINATIONS.ENG101_MAT110]: {
    title: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG101_MAT110],
    desc: "Placed out of both non-credit foundations; begins directly with ENG101 and MAT110.",
  },
  [PLACEMENT_COMBINATIONS.ENG102_MAT092]: {
    title: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG102_MAT092],
    desc: "Placed directly into ENG102; takes non-credit MAT092 in Semester 1.",
  },
  [PLACEMENT_COMBINATIONS.ENG102_MAT110]: {
    title: PLACEMENT_LABELS[PLACEMENT_COMBINATIONS.ENG102_MAT110],
    desc: "Placed directly into ENG102 and MAT110; waives both non-credit foundations.",
  },
};

export function renderOnboardingView({ onboardingState, theme, canCancel }) {
  const { step, draftMajor, draftPlacement, draftName } = onboardingState;
  const isStep1 = step === 1;
  const canProceedStep1 = Boolean(draftMajor);
  const canConfirmStep2 = Boolean(draftMajor && draftPlacement);

  const step1CardsHtml = MAJOR_OPTIONS.map((opt) => {
    const selected = draftMajor === opt.id;
    return `
      <button type="button"
        data-action="onboarding-select-major"
        data-major="${opt.id}"
        aria-pressed="${selected ? "true" : "false"}"
        class="text-left p-5 rounded-lg border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
          selected
            ? "border-2 border-[#00529B] dark:border-blue-400 bg-sky-50/50 dark:bg-blue-950/45 ring-2 ring-[#0EA5E9]/25 dark:ring-blue-400/25"
            : "border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0EA5E9]/70 dark:hover:border-slate-600"
        }">
        <div class="flex items-start justify-between gap-3">
          <div>
            <div class="font-mono text-[13px] font-medium text-[#00529B] dark:text-blue-400">
              ${opt.code} Program
            </div>
            <h3 class="font-heading text-base sm:text-[17px] font-semibold text-[#0F172A] dark:text-white mt-1 leading-snug">
              ${escapeHtml(opt.title)}
            </h3>
          </div>
          <span class="inline-flex items-center gap-1 text-[13px] font-medium shrink-0 ${
            selected
              ? "text-[#00529B] dark:text-blue-300 font-semibold"
              : "text-[#64748B] dark:text-slate-400"
          }">
            ${icon(selected ? "checkCircle" : "chevronRight", "w-4 h-4")}
            <span>${selected ? "Selected" : "Select"}</span>
          </span>
        </div>
        <p class="text-sm sm:text-[15px] text-[#334155] dark:text-slate-400 leading-relaxed">
          ${escapeHtml(opt.summary)}
        </p>
      </button>
    `;
  }).join("");

  const step2CardsHtml = PLACEMENT_LIST.map((placementId, idx) => {
    const meta = PLACEMENT_OPTIONS_META[placementId];
    const selected = draftPlacement === placementId;
    return `
      <button type="button"
        data-action="onboarding-select-placement"
        data-placement="${placementId}"
        aria-pressed="${selected ? "true" : "false"}"
        class="text-left p-4 rounded-lg border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
          selected
            ? "border-2 border-[#00529B] dark:border-blue-400 bg-sky-50/50 dark:bg-blue-950/45 ring-2 ring-[#0EA5E9]/25 dark:ring-blue-400/25"
            : "border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#0EA5E9]/70 dark:hover:border-slate-600"
        }">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="font-mono text-[13px] font-medium text-[#64748B] dark:text-slate-400 tabular-nums">0${idx + 1}</span>
            <span class="font-mono text-[15px] font-semibold text-[#0F172A] dark:text-white">${escapeHtml(meta.title)}</span>
          </div>
          <span class="inline-flex items-center gap-1 text-[13px] font-medium shrink-0 ${
            selected
              ? "text-[#00529B] dark:text-blue-300 font-semibold"
              : "text-[#64748B] dark:text-slate-400"
          }">
            ${icon(selected ? "checkCircle" : "chevronRight", "w-4 h-4")}
            <span>${selected ? "Selected" : "Choose"}</span>
          </span>
        </div>
        <p class="text-sm text-[#334155] dark:text-slate-400 leading-relaxed">
          ${escapeHtml(meta.desc)}
        </p>
      </button>
    `;
  }).join("");

  return `
    <div class="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950">
      <!-- Clean Institutional Onboarding Header -->
      <div class="border-b border-[#001633] bg-[#002147] text-white dark:border-slate-800 dark:bg-slate-900">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 h-15 sm:h-16 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-md bg-[#0F172A] border border-white/15 border-b-2 border-b-[#EC008C] dark:border-0 dark:bg-blue-600 text-white inline-flex items-center justify-center shrink-0">
              ${icon("graduation", "w-4 h-4")}
            </span>
            <span class="font-heading font-bold text-base sm:text-[17px] tracking-tight text-white whitespace-nowrap">
              BRACU Course Tracker
            </span>
            <span class="hidden sm:inline-block font-mono text-[11px] font-medium tracking-wide text-[#38BDF8] dark:text-blue-400 pl-2.5 border-l border-white/20 dark:border-slate-700 whitespace-nowrap">
              CSE
            </span>
          </div>
          <div class="flex items-center gap-2">
            ${
              canCancel
                ? `<button type="button" data-action="onboarding-cancel"
                    class="min-h-[44px] px-3.5 py-2 text-sm font-medium rounded-md border border-white/20 bg-white/10 text-white hover:bg-white/20 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap">
                    Cancel
                   </button>`
                : ""
            }
            <button type="button" data-action="toggle-theme"
              aria-label="${theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}"
              class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-md border border-white/20 bg-white/10 text-white hover:bg-white/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer">
              ${icon(theme === "dark" ? "sun" : "moon", "w-4 h-4")}
            </button>
          </div>
        </div>
      </div>

      <!-- Main Onboarding Card -->
      <div class="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div class="w-full max-w-3xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
          <!-- Step Progress Bar -->
          <div class="px-6 py-5 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div class="font-mono text-[13px] font-medium text-[#00529B] dark:text-blue-400">
                Academic Setup · Step ${step} of 2
              </div>
              <h1 class="font-heading text-2xl sm:text-[30px] font-bold tracking-[-0.02em] leading-tight text-[#0F172A] dark:text-white mt-1">
                ${isStep1 ? "Select Your Degree Major" : "Select Your Placement Combination"}
              </h1>
            </div>
            <div class="flex items-center gap-2 text-[13px] font-mono">
              <span class="px-2.5 py-1 rounded border ${
                isStep1
                  ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-blue-600 dark:border-blue-600 font-semibold"
                  : "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700 font-medium"
              }">1. Major</span>
              <span class="text-[#64748B] dark:text-slate-400">→</span>
              <span class="px-2.5 py-1 rounded border ${
                !isStep1
                  ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-blue-600 dark:border-blue-600 font-semibold"
                  : "bg-white text-[#64748B] border-[#E2E8F0] dark:bg-slate-900 dark:text-slate-400 dark:border-slate-700"
              }">2. Placement</span>
            </div>
          </div>

          <!-- Step Content -->
          <div class="p-6 space-y-6">
            ${
              isStep1
                ? `<div class="space-y-4">
                    <p class="text-[15px] sm:text-base text-[#334155] dark:text-slate-400 leading-relaxed">
                      Choose your BRAC University undergraduate computing program to load the official semester structure, prerequisite chain, and elective slots.
                    </p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      ${step1CardsHtml}
                    </div>
                   </div>`
                : `<div class="space-y-5">
                    <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-md bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-800 text-sm">
                      <div>
                        <span class="text-[#64748B] dark:text-slate-400">Selected Major:</span>
                        <span class="font-semibold text-[#0F172A] dark:text-white ml-1">
                          ${draftMajor === MAJORS.CS ? "Computer Science (CS)" : "Computer Science and Engineering (CSE)"}
                        </span>
                      </div>
                      <button type="button" data-action="onboarding-back"
                        class="min-h-[44px] inline-flex items-center px-2 font-medium text-[#00529B] dark:text-blue-400 hover:underline cursor-pointer">
                        Change Major
                      </button>
                    </div>

                    <div>
                      <p class="text-[15px] sm:text-base text-[#334155] dark:text-slate-400 leading-relaxed mb-3.5">
                        Select your first-semester English and Mathematics placement combination from the admission test results.
                      </p>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        ${step2CardsHtml}
                      </div>
                    </div>

                    <div class="pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                      <label for="onboardingNameInput" class="block text-[13px] font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
                        Student Name (Optional)
                      </label>
                      <input type="text" id="onboardingNameInput" data-action="onboarding-edit-name"
                        value="${escapeHtml(draftName)}"
                        placeholder="Enter your name to personalize your profile"
                        class="min-h-[44px] w-full sm:max-w-sm px-3.5 py-2 text-[15px] rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:border-[#0EA5E9]" />
                    </div>
                   </div>`
            }
          </div>

          <!-- Footer Actions -->
          <div class="px-6 py-4 border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/35 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            ${
              isStep1
                ? `<span class="text-sm text-[#475569] dark:text-slate-400">
                    ${canProceedStep1 ? `Selected: ${draftMajor}. Continue to choose placement.` : "Select CS or CSE to continue."}
                   </span>
                   <button type="button" data-action="onboarding-next"
                     ${canProceedStep1 ? "" : "disabled"}
                     class="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[15px] font-medium rounded-md transition-colors whitespace-nowrap ${
                       canProceedStep1
                         ? "bg-[#00529B] text-white hover:bg-[#003F7A] dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                         : "bg-slate-200 text-[#475569] dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed"
                     }">
                     <span>Continue to Placement</span>
                     ${icon("arrowRight", "w-4 h-4")}
                   </button>`
                : `<button type="button" data-action="onboarding-back"
                     class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm sm:text-[15px] font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap">
                     <span>← Back</span>
                   </button>
                   <div class="flex flex-col sm:flex-row sm:items-center gap-3">
                     <span class="text-sm text-[#475569] dark:text-slate-400">
                       ${canConfirmStep2 ? `${draftMajor} · ${escapeHtml(PLACEMENT_LABELS[draftPlacement])}` : "Select a placement combination to finish."}
                     </span>
                     <button type="button" data-action="onboarding-confirm"
                       ${canConfirmStep2 ? "" : "disabled"}
                       class="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[15px] font-medium rounded-md transition-colors whitespace-nowrap ${
                         canConfirmStep2
                           ? "bg-[#00529B] text-white hover:bg-[#003F7A] dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                           : "bg-slate-200 text-[#475569] dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed"
                       }">
                       ${icon("checkCircle", "w-4 h-4")}
                       <span>Start Course Roadmap</span>
                     </button>
                   </div>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
}
