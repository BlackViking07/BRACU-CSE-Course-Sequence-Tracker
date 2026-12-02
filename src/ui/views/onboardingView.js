import {
  PLACEMENT_COMBINATIONS,
  PLACEMENT_LABELS,
  PLACEMENT_LIST,
  majorUsesPlacementChoice,
} from "../../data/constants.js";
import { getAllProgramMeta, getProgramMeta } from "../../data/sequenceService.js";
import { icon } from "../icons.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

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
  const {
    step,
    draftMajor,
    draftPlacement,
    draftName,
    isPlacementPickerOnly = false,
  } = onboardingState;
  const isStep1 = step === 1;
  const canProceedStep1 = Boolean(draftMajor);
  const selectedUsesPlacement = draftMajor
    ? majorUsesPlacementChoice(draftMajor)
    : true;
  const canConfirmStep2 = Boolean(draftMajor && draftPlacement);
  const isDark = theme === "dark";
  const programList = getAllProgramMeta();
  const activeDraftMeta = draftMajor ? getProgramMeta(draftMajor) : null;

  const step1CardsHtml = programList
    .map((meta) => {
      const selected = draftMajor === meta.major;
      return `
      <button type="button"
        data-action="onboarding-select-major"
        data-major="${meta.major}"
        aria-pressed="${selected ? "true" : "false"}"
        class="text-left p-5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
          selected
            ? "border-2 border-[#2563EB] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E293B] ring-2 ring-[#2563EB]/20 dark:ring-[#60A5FA]/20 shadow-[var(--shadow-card)]"
            : "border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] hover:border-[#2563EB]/60 dark:hover:border-[#60A5FA]/60 shadow-[var(--shadow-card)]"
        }">
        <div class="flex items-start justify-between gap-3">
          <div>
            <div class="font-mono text-[13px] font-semibold text-[#4F46E5] dark:text-[#818CF8]">
              ${escapeHtml(meta.major)} Program
            </div>
            <h3 class="font-heading text-base sm:text-[17px] font-semibold text-[#172B4D] dark:text-[#F1F5F9] mt-1 leading-snug">
              ${escapeHtml(meta.shortName)}
            </h3>
          </div>
          <span class="inline-flex items-center gap-1 text-[13px] font-semibold shrink-0 ${
            selected
              ? "text-[#2563EB] dark:text-[#60A5FA]"
              : "text-[#64748B] dark:text-[#94A3B8]"
          }">
            ${icon(selected ? "checkCircle" : "chevronRight", "w-4 h-4")}
            <span>${selected ? "Selected" : "Select"}</span>
          </span>
        </div>
        <p class="text-sm sm:text-[15px] text-[#334155] dark:text-[#94A3B8] leading-relaxed">
          ${escapeHtml(meta.summary)}
        </p>
      </button>
    `;
    })
    .join("");

  const step2CardsHtml = PLACEMENT_LIST.map((placementId, idx) => {
    const meta = PLACEMENT_OPTIONS_META[placementId];
    const selected = draftPlacement === placementId;
    return `
      <button type="button"
        data-action="onboarding-select-placement"
        data-placement="${placementId}"
        aria-pressed="${selected ? "true" : "false"}"
        class="text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
          selected
            ? "border-2 border-[#2563EB] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E293B] ring-2 ring-[#2563EB]/20 dark:ring-[#60A5FA]/20 shadow-[var(--shadow-card)]"
            : "border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] hover:border-[#2563EB]/60 dark:hover:border-[#60A5FA]/60 shadow-[var(--shadow-card)]"
        }">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="font-mono text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] tabular-nums">0${idx + 1}</span>
            <span class="font-mono text-[15px] font-semibold text-[#172B4D] dark:text-[#F1F5F9]">${escapeHtml(meta.title)}</span>
          </div>
          <span class="inline-flex items-center gap-1 text-[13px] font-semibold shrink-0 ${
            selected
              ? "text-[#2563EB] dark:text-[#60A5FA]"
              : "text-[#64748B] dark:text-[#94A3B8]"
          }">
            ${icon(selected ? "checkCircle" : "chevronRight", "w-4 h-4")}
            <span>${selected ? "Selected" : "Choose"}</span>
          </span>
        </div>
        <p class="text-sm text-[#334155] dark:text-[#94A3B8] leading-relaxed">
          ${escapeHtml(meta.desc)}
        </p>
      </button>
    `;
  }).join("");

  const nameFieldHtml = `
    <div class="pt-3 border-t border-[#E2E8F0] dark:border-[#334155]">
      <label for="onboardingNameInput" class="block text-[13px] font-medium text-[#172B4D] dark:text-[#CBD5E1] mb-1.5">
        Student Name (Optional)
      </label>
      <input type="text" id="onboardingNameInput" data-action="onboarding-edit-name"
        value="${escapeHtml(draftName)}"
        placeholder="Enter your name to personalize your profile"
        class="ui-input min-h-[44px] w-full sm:max-w-sm px-3.5 py-2 text-[15px] rounded-lg" />
    </div>
  `;

  const stepEyebrow = isStep1
    ? !selectedUsesPlacement
      ? "Academic Setup · Step 1 of 1"
      : "Academic Setup · Step 1 of 2"
    : isPlacementPickerOnly
      ? `Choose Placement · ${draftMajor}`
      : "Academic Setup · Step 2 of 2";

  const stepPillsHtml =
    isStep1 && !selectedUsesPlacement
      ? `<span class="px-2.5 py-1 rounded-md border bg-[#2563EB] text-white border-[#2563EB] font-semibold">1. Major</span>`
      : `<span class="px-2.5 py-1 rounded-md border ${
          isStep1
            ? "bg-[#2563EB] text-white border-[#2563EB] font-semibold"
            : "bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/40 dark:bg-[#16A34A]/20 dark:text-[#4ADE80] dark:border-[#22C55E]/40 font-medium"
        }">1. Major</span>
        <span class="text-[#64748B] dark:text-[#94A3B8]">→</span>
        <span class="px-2.5 py-1 rounded-md border ${
          !isStep1
            ? "bg-[#2563EB] text-white border-[#2563EB] font-semibold"
            : "bg-white text-[#64748B] border-[#E2E8F0] dark:bg-[#111C2E] dark:text-[#94A3B8] dark:border-[#334155]"
        }">2. Placement</span>`;

  return `
    <div class="min-h-screen flex flex-col bg-[#F5F7FB] dark:bg-[#0B1220]">
      <!-- Onboarding Top Bar -->
      <div class="border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md text-[#172B4D] dark:border-[#334155] dark:bg-[#111C2E]/95 dark:text-[#F1F5F9]">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white shadow-[0_2px_6px_rgba(37,99,235,0.28)] inline-flex items-center justify-center shrink-0">
              ${icon("graduation", "w-4 h-4")}
            </span>
            <span class="font-heading font-bold text-base sm:text-[17px] tracking-tight text-[#172B4D] dark:text-[#F1F5F9] whitespace-nowrap">
              BRACU Course Tracker
            </span>
            <span class="hidden sm:inline-block font-mono text-[11px] font-semibold tracking-wide text-[#4F46E5] dark:text-[#818CF8] pl-2.5 border-l border-[#E2E8F0] dark:border-[#334155] whitespace-nowrap">
              ${programList.map((m) => m.major).join(" · ")}
            </span>
          </div>
          <div class="flex items-center gap-2">
            ${
              canCancel
                ? `<button type="button" data-action="onboarding-cancel"
                    class="ui-btn-secondary min-h-[44px] px-3.5 py-2 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap">
                    Cancel
                   </button>`
                : ""
            }
            <button type="button" data-action="toggle-theme"
              aria-label="${isDark ? "Switch to light mode" : "Switch to dark mode"}"
              class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg border border-[#E2E8F0] bg-[#F5F7FB] text-[#172B4D] hover:border-[#2563EB] hover:text-[#2563EB] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:hover:border-[#60A5FA] transition-colors cursor-pointer">
              ${icon(isDark ? "sun" : "moon", "w-4 h-4")}
            </button>
          </div>
        </div>
      </div>

      <!-- Main Onboarding Card -->
      <div class="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div class="w-full max-w-4xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#334155] rounded-xl shadow-[var(--shadow-card)] overflow-hidden">
          <!-- Step Progress Bar -->
          <div class="px-6 py-5 border-b border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B]/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div class="font-mono text-[13px] font-semibold text-[#4F46E5] dark:text-[#818CF8]">
                ${escapeHtml(stepEyebrow)}
              </div>
              <h1 class="font-heading text-2xl sm:text-[30px] font-bold tracking-[-0.02em] leading-tight text-[#172B4D] dark:text-[#F1F5F9] mt-1">
                ${isStep1 ? "Select Your Degree Major" : "Select Your Placement Combination"}
              </h1>
            </div>
            <div class="flex items-center gap-2 text-[13px] font-mono">
              ${stepPillsHtml}
            </div>
          </div>

          <!-- Step Content -->
          <div class="p-6 space-y-6">
            ${
              isStep1
                ? `<div class="space-y-4">
                    <p class="text-[15px] sm:text-base text-[#334155] dark:text-[#94A3B8] leading-relaxed">
                      Choose your BRAC University undergraduate degree program to load the official semester structure, prerequisite chain, and elective slots.
                    </p>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                      ${step1CardsHtml}
                    </div>
                    ${draftMajor && !selectedUsesPlacement ? nameFieldHtml : ""}
                   </div>`
                : `<div class="space-y-5">
                    <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#F5F7FB] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-sm">
                      <div>
                        <span class="text-[#64748B] dark:text-[#94A3B8]">Selected Major:</span>
                        <span class="font-semibold text-[#172B4D] dark:text-[#F1F5F9] ml-1">
                          ${escapeHtml(activeDraftMeta?.shortName || draftMajor || "")}
                        </span>
                      </div>
                      <button type="button" data-action="onboarding-back"
                        class="min-h-[44px] inline-flex items-center px-2 font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer">
                        Change Major
                      </button>
                    </div>

                    <div>
                      <p class="text-[15px] sm:text-base text-[#334155] dark:text-[#94A3B8] leading-relaxed mb-3.5">
                        Select your first-semester English and Mathematics placement combination from the admission test results.
                      </p>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        ${step2CardsHtml}
                      </div>
                    </div>

                    ${nameFieldHtml}
                   </div>`
            }
          </div>

          <!-- Footer Actions -->
          <div class="px-6 py-4 border-t border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B]/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            ${
              isStep1
                ? `<span class="text-sm text-[#64748B] dark:text-[#94A3B8]">
                    ${
                      canProceedStep1
                        ? !selectedUsesPlacement
                          ? `Selected: <strong class="text-[#172B4D] dark:text-[#F1F5F9]">${escapeHtml(draftMajor)}</strong>. Ready to launch your roadmap.`
                          : `Selected: <strong class="text-[#172B4D] dark:text-[#F1F5F9]">${escapeHtml(draftMajor)}</strong>. Continue to choose placement.`
                        : `Select ${programList.map((m) => m.major).join(", ")} to continue.`
                    }
                   </span>
                   <button type="button" data-action="onboarding-next"
                     ${canProceedStep1 ? "" : "disabled"}
                     class="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[15px] font-semibold rounded-lg transition-all whitespace-nowrap ${
                       canProceedStep1
                         ? "ui-btn-primary cursor-pointer"
                         : "bg-slate-200 text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8] cursor-not-allowed"
                     }">
                     ${
                       canProceedStep1 && !selectedUsesPlacement
                         ? `${icon("checkCircle", "w-4 h-4")}<span>Start Course Roadmap</span>`
                         : `<span>Continue to Placement</span>${icon("arrowRight", "w-4 h-4")}`
                     }
                   </button>`
                : `<button type="button" data-action="onboarding-back"
                     class="ui-btn-secondary min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm sm:text-[15px] font-medium rounded-lg cursor-pointer whitespace-nowrap">
                     <span>← Back</span>
                   </button>
                   <div class="flex flex-col sm:flex-row sm:items-center gap-3">
                     <span class="text-sm text-[#64748B] dark:text-[#94A3B8]">
                       ${canConfirmStep2 ? `${escapeHtml(draftMajor)} · ${escapeHtml(PLACEMENT_LABELS[draftPlacement])}` : "Select a placement combination to finish."}
                     </span>
                     <button type="button" data-action="onboarding-confirm"
                       ${canConfirmStep2 ? "" : "disabled"}
                       class="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[15px] font-semibold rounded-lg transition-all whitespace-nowrap ${
                         canConfirmStep2
                           ? "ui-btn-primary cursor-pointer"
                           : "bg-slate-200 text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8] cursor-not-allowed"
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
