import {
  MAJOR_LIST,
  PLACEMENT_LABELS,
  getPlacementsForMajor,
  majorUsesPlacementChoice,
} from "../../data/constants.js";
import { icon } from "../icons.js";
import {
  computeSequenceCreditSummary,
  computeSequenceMetrics,
  explainCourseEligibility,
  formatCreditsLabel,
  getCategoryMeta,
  getCourseDisplayCode,
  getCourseStateFlags,
  getEditablePlaceholder,
  getEditableSlotTitle,
  isCourseDone,
  matchesSearchQuery,
} from "../courseHelpers.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getNodeVisualClasses(flags, cat, hasFocus, isSearchMatch, hasSearch) {
  const base = `${cat.nodeBg} ${cat.topStripe}`;

  // Search dimming when no course is hovered/selected
  if (!hasFocus && hasSearch && !isSearchMatch) {
    return `${base} ${cat.nodeBorder} roadmap-node-dimmed`;
  }

  if (flags.isSelected) {
    return `${base} border-2 border-[#2563EB] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E293B] ring-2 ring-[#2563EB]/25 dark:ring-[#60A5FA]/25 z-20`;
  }
  if (flags.isHpOfSelected) {
    return `${base} border-2 border-[#DC2626] dark:border-[#F87171] ring-2 ring-[#DC2626]/20 z-10`;
  }
  if (flags.isSpOfSelected) {
    return `${base} border-2 border-dashed border-[#D97706] dark:border-[#FBBF24] ring-2 ring-[#D97706]/20 z-10`;
  }
  if (flags.isUnlockedHpBySelected || flags.isUnlockedSpBySelected) {
    return `${base} border-2 border-[#6366F1] dark:border-[#818CF8] ring-2 ring-[#6366F1]/20 z-10`;
  }

  if (hasFocus && !flags.isRelatedToFocus) {
    return `${base} ${cat.nodeBorder} roadmap-node-dimmed`;
  }

  if (flags.isCompleted) {
    return `bg-[#16A34A]/[0.06] dark:bg-[#16A34A]/[0.14] border border-[#16A34A]/50 dark:border-[#22C55E]/60 border-t-2 border-t-[#16A34A] dark:border-t-[#22C55E]`;
  }

  if (flags.isReady) {
    return `${cat.nodeBg} border border-[#6366F1]/65 dark:border-[#818CF8]/75 border-t-2 border-t-[#6366F1] dark:border-t-[#818CF8] ring-1 ring-[#6366F1]/15 dark:ring-[#818CF8]/15`;
  }

  return `bg-[#F8FAFC] dark:bg-[#0E1728] ${cat.topStripe} ${cat.nodeBorder}`;
}

function renderStatusFooter(flags, course, sequence, configState) {
  if (flags.isSelected) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] leading-snug">
      ${icon("focus", "w-3.5 h-3.5 shrink-0")}
      <span>Selected</span>
    </span>`;
  }
  if (flags.isHpOfSelected) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] dark:text-[#FCA5A5] leading-snug">
      ${icon("shieldAlert", "w-3.5 h-3.5 shrink-0")}
      <span>Hard Prereq</span>
    </span>`;
  }
  if (flags.isSpOfSelected) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] leading-snug">
      ${icon("gitBranch", "w-3.5 h-3.5 shrink-0")}
      <span>Soft Prereq</span>
    </span>`;
  }
  if (flags.isUnlockedHpBySelected || flags.isUnlockedSpBySelected) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-[#A5B4FC] leading-snug">
      ${icon("arrowDownRight", "w-3.5 h-3.5 shrink-0")}
      <span>${flags.isUnlockedHpBySelected ? "Unlocks (HP)" : "Unlocks (SP)"}</span>
    </span>`;
  }
  if (flags.isCompleted) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] leading-snug">
      ${icon("checkCircle", "w-3.5 h-3.5 shrink-0")}
      <span>${flags.isWaived ? "Waived" : "Completed"}</span>
    </span>`;
  }
  if (flags.isReady) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-[#A5B4FC] leading-snug">
      ${icon("unlock", "w-3.5 h-3.5 shrink-0")}
      <span>Available to Take</span>
    </span>`;
  }

  const missingNames = flags.missingHpIds
    .map((id) =>
      getCourseDisplayCode(
        sequence.courseMap[id] || { id, code: id },
        configState.text,
      ),
    )
    .join(" + ");

  return `<span class="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate leading-snug" title="Locked — complete ${escapeHtml(missingNames)} first">
    ${icon("lock", "w-3.5 h-3.5 shrink-0")}
    <span class="truncate">Needs ${escapeHtml(missingNames)}</span>
  </span>`;
}

function renderRoadmapNode(
  course,
  sequence,
  configState,
  focusCourseId,
  searchQuery,
) {
  const cat = getCategoryMeta(course.cat);
  const flags = getCourseStateFlags(course, sequence, configState, focusCourseId);
  const hasFocus = Boolean(focusCourseId && sequence.courseMap[focusCourseId]);
  const hasSearch = searchQuery.trim().length > 0;
  const isSearchMatch = matchesSearchQuery(course, searchQuery, configState);

  const nodeClasses = getNodeVisualClasses(
    flags,
    cat,
    hasFocus,
    isSearchMatch,
    hasSearch,
  );
  const displayCode = getCourseDisplayCode(course, configState.text);
  const slotTitle = getEditableSlotTitle(course);
  const customVal = configState.text?.[course.id] ?? "";

  const hpText = course.hp?.length
    ? course.hpLabel ||
      course.hp.map((id) => sequence.courseMap[id]?.code || id).join("+")
    : "";
  const spText = course.sp?.length
    ? course.spLabel ||
      course.sp.map((id) => sequence.courseMap[id]?.code || id).join("+")
    : "";

  const missingSpNames = flags.missingSpIds
    .map((id) => sequence.courseMap[id]?.code || id)
    .join(", ");

  return `
    <div
      data-course-card="${escapeHtml(course.id)}"
      tabindex="0"
      role="button"
      aria-pressed="${flags.isSelected ? "true" : "false"}"
      aria-label="${escapeHtml(displayCode)}, ${escapeHtml(cat.label)}"
      class="roadmap-node relative min-w-0 rounded-lg ${nodeClasses} p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA]">

      <!-- Top row: Category label + Completion Checkbox -->
      <div class="flex items-start justify-between gap-1.5 min-w-0">
        <span class="text-[11px] sm:text-xs font-semibold ${cat.accentText} leading-tight truncate">
          ${escapeHtml(cat.label)}
        </span>
        ${
          flags.isWaived
            ? `<span class="text-[11px] font-mono font-semibold text-[#15803D] dark:text-[#4ADE80] shrink-0">WAIVED</span>`
            : `<label class="inline-flex items-center justify-center cursor-pointer min-w-[44px] min-h-[44px] -m-2.5 shrink-0" data-stop-card-select="true">
                <input type="checkbox"
                  data-action="toggle-course"
                  data-course-id="${escapeHtml(course.id)}"
                  ${flags.isCompleted ? "checked" : ""}
                  aria-label="Mark ${escapeHtml(displayCode)} as completed"
                  class="w-4 h-4 rounded border-[#CBD5E1] dark:border-[#475569] text-[#16A34A] accent-[#16A34A] dark:accent-[#22C55E] cursor-pointer" />
               </label>`
        }
      </div>

      <!-- Course Code / Inline Editable Input -->
      <div class="min-w-0">
        ${
          course.editable
            ? `<div class="mb-1 min-w-0">
                 <span class="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] leading-snug break-words">${escapeHtml(slotTitle)}</span>
               </div>
               <input type="text"
                 data-action="edit-course-code"
                 data-course-id="${escapeHtml(course.id)}"
                 data-stop-card-select="true"
                 value="${escapeHtml(customVal)}"
                 placeholder="${escapeHtml(getEditablePlaceholder(course, sequence.major, true))}"
                 aria-label="Custom course code for ${escapeHtml(course.code)}"
                 class="ui-input w-full min-w-0 px-2 py-1 text-[13px] font-mono font-medium rounded-md" />`
            : `<div class="font-heading text-[15px] sm:text-base font-semibold tracking-tight ${
                flags.isCompleted
                  ? "text-[#14532D] dark:text-[#DCFCE7]"
                  : flags.isLocked
                    ? "text-[#475569] dark:text-[#CBD5E1]"
                    : "text-[#172B4D] dark:text-[#F1F5F9]"
              } leading-snug break-words min-w-0">
                ${escapeHtml(course.code)}
               </div>`
        }
        ${
          course.isMilestone || course.isOptionalDeferred || course.credits === 0
            ? `<div class="text-xs text-[#64748B] dark:text-[#94A3B8] leading-snug mt-0.5">${escapeHtml(formatCreditsLabel(course))}</div>`
            : ""
        }
      </div>

      <!-- HP / SP line + Readiness Status -->
      <div class="pt-1.5 border-t border-[#E2E8F0] dark:border-[#334155]/80 space-y-1 min-w-0">
        ${
          hpText || spText
            ? `<div class="text-xs leading-snug text-[#475569] dark:text-[#94A3B8] font-mono truncate">
                ${hpText ? `<span class="font-semibold text-[#DC2626] dark:text-[#FCA5A5]">HP:</span> ${escapeHtml(hpText)}` : ""}
                ${hpText && spText ? ` · ` : ""}
                ${spText ? `<span class="font-semibold text-[#B45309] dark:text-[#FBBF24]">SP:</span> ${escapeHtml(spText)}` : ""}
               </div>`
            : ""
        }

        <div data-status-slot="true" class="flex items-center justify-between gap-1 min-w-0">
          ${renderStatusFooter(flags, course, sequence, configState)}
        </div>

        ${
          flags.hasSoftWarning
            ? `<div class="inline-flex items-center gap-1 text-xs font-medium text-[#B45309] dark:text-[#FBBF24] leading-snug min-w-0 max-w-full">
                ${icon("alertTriangle", "w-3.5 h-3.5 shrink-0")}
                <span class="truncate">SP pending: ${escapeHtml(missingSpNames)}</span>
               </div>`
            : ""
        }
      </div>
    </div>
  `;
}

export function renderCourseDetailsPanel({
  course,
  sequence,
  configState,
  isModal = false,
}) {
  if (!course) return "";

  const cat = getCategoryMeta(course.cat);
  const flags = getCourseStateFlags(course, sequence, configState, course.id);
  const explanation = explainCourseEligibility(course, sequence, configState);
  const displayCode = getCourseDisplayCode(course, configState.text);
  const hasPrereqEdges = Boolean(
    sequence.hasPrerequisites ??
      Object.values(sequence.courseMap || {}).some(
        (c) => (c.hp && c.hp.length > 0) || (c.sp && c.sp.length > 0),
      ),
  );

  const renderNodeLinks = (ids, emptyText, tone) => {
    if (!ids || ids.length === 0) {
      return `<p class="text-sm text-[#64748B] dark:text-[#94A3B8]">${escapeHtml(emptyText)}</p>`;
    }
    return `
      <div class="space-y-2">
        ${ids
          .map((id) => {
            const target = sequence.courseMap[id];
            if (!target) return "";
            const done = isCourseDone(id, configState);
            const targetCode = getCourseDisplayCode(target, configState.text);
            const borderTone =
              tone === "hp"
                ? "border-[#DC2626]/30 dark:border-[#F87171]/35 hover:border-[#DC2626] dark:hover:border-[#F87171]"
                : tone === "sp"
                  ? "border-[#D97706]/30 dark:border-[#FBBF24]/35 hover:border-[#D97706] dark:hover:border-[#FBBF24]"
                  : "border-[#E2E8F0] dark:border-[#334155] hover:border-[#6366F1] dark:hover:border-[#818CF8]";

            return `
              <button type="button" data-action="select-course" data-course-id="${escapeHtml(id)}"
                class="w-full text-left px-3 py-2.5 rounded-lg border ${borderTone} bg-[#F5F7FB] dark:bg-[#1E293B] flex items-center justify-between gap-2 transition-colors cursor-pointer">
                <div class="min-w-0">
                  <div class="font-heading text-[15px] font-semibold text-[#172B4D] dark:text-[#F1F5F9] truncate">${escapeHtml(targetCode)}</div>
                  <div class="text-[13px] text-[#64748B] dark:text-[#94A3B8]">Semester ${escapeHtml(target.semester)}</div>
                </div>
                <span class="inline-flex items-center gap-1 text-[13px] font-medium shrink-0 ${
                  done
                    ? "text-[#15803D] dark:text-[#4ADE80]"
                    : "text-[#475569] dark:text-[#CBD5E1]"
                }">
                  ${icon(done ? "checkCircle" : "chevronRight", "w-4 h-4")}
                  <span>${done ? "Completed" : "Incomplete"}</span>
                </span>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  };

  const statusBannerStyle =
    explanation.statusTone === "completed"
      ? "bg-[#16A34A]/10 dark:bg-[#16A34A]/15 border-[#16A34A]/35 dark:border-[#22C55E]/40 text-[#14532D] dark:text-[#DCFCE7]"
      : explanation.statusTone === "locked"
        ? "bg-[#DC2626]/8 dark:bg-[#DC2626]/15 border-[#DC2626]/30 dark:border-[#F87171]/35 text-[#7F1D1D] dark:text-[#FEE2E2]"
        : "bg-[#6366F1]/10 dark:bg-[#6366F1]/20 border-[#6366F1]/35 dark:border-[#818CF8]/40 text-[#312E81] dark:text-[#E0E7FF]";

  return `
    <div class="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
      <div class="p-4 sm:p-5 space-y-3.5">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="text-[13px] font-semibold ${cat.accentText}">
              ${escapeHtml(cat.label)} · Semester ${escapeHtml(course.semester)}
            </div>
            <h3 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#172B4D] dark:text-[#F1F5F9] mt-0.5 break-words">
              ${escapeHtml(displayCode)}
            </h3>
            ${
              course.editable && displayCode !== course.code
                ? `<div class="text-[13px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">Slot: ${escapeHtml(course.code)}</div>`
                : ""
            }
          </div>
          ${
            isModal
              ? `<button type="button" data-action="close-detail-modal" aria-label="Close course details"
                  class="ui-btn-secondary min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg cursor-pointer shrink-0">
                  ${icon("close", "w-4 h-4")}
                 </button>`
              : `<button type="button" data-action="clear-selection"
                  class="min-h-[44px] px-2 inline-flex items-center text-[13px] font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA] whitespace-nowrap cursor-pointer shrink-0">
                  Reset Selection
                 </button>`
          }
        </div>

        <!-- Availability / Lock Explanation -->
        <div class="p-3.5 rounded-lg border text-sm leading-relaxed ${statusBannerStyle}">
          <div class="font-semibold flex items-center gap-2">
            ${icon(
              explanation.statusTone === "completed"
                ? "checkCircle"
                : explanation.statusTone === "locked"
                  ? "lock"
                  : "unlock",
              `w-4 h-4 shrink-0 ${
                explanation.statusTone === "locked"
                  ? "text-[#DC2626] dark:text-[#FCA5A5]"
                  : explanation.statusTone === "completed"
                    ? "text-[#16A34A] dark:text-[#4ADE80]"
                    : "text-[#4F46E5] dark:text-[#A5B4FC]"
              }`,
            )}
            <span>${escapeHtml(explanation.availabilityText)}</span>
          </div>
          ${
            explanation.spWarningText
              ? `<div class="mt-2 pt-2 border-t border-current/15 text-[13px] text-[#B45309] dark:text-[#FBBF24] flex items-start gap-1.5">
                  ${icon("alertTriangle", "w-4 h-4 shrink-0 mt-0.5")}
                  <span>${escapeHtml(explanation.spWarningText)}</span>
                 </div>`
              : ""
          }
        </div>

        <div class="text-sm text-[#64748B] dark:text-[#94A3B8] flex items-center justify-between gap-2">
          <span>Credit Metadata</span>
          <span class="font-medium text-[#172B4D] dark:text-[#F1F5F9]">${escapeHtml(formatCreditsLabel(course))}</span>
        </div>

        ${
          course.editable
            ? `<div>
                <label for="detailCustomCode-${escapeHtml(course.id)}" class="block text-[13px] font-medium text-[#334155] dark:text-[#CBD5E1] mb-1.5">
                  Custom Course Code
                </label>
                <input type="text"
                  id="detailCustomCode-${escapeHtml(course.id)}"
                  data-action="edit-course-code"
                  data-course-id="${escapeHtml(course.id)}"
                  value="${escapeHtml(configState.text?.[course.id] ?? "")}"
                  placeholder="${escapeHtml(getEditablePlaceholder(course, sequence.major, false))}"
                  class="ui-input w-full min-h-[44px] px-3 py-2 text-[15px] font-mono rounded-lg" />
               </div>`
            : ""
        }

        ${
          !flags.isWaived
            ? `<button type="button"
                data-action="toggle-course-btn"
                data-course-id="${escapeHtml(course.id)}"
                data-next-done="${flags.isCompleted ? "false" : "true"}"
                class="min-h-[44px] w-full py-2.5 px-3.5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  flags.isCompleted
                    ? "ui-btn-secondary"
                    : "ui-btn-primary"
                }">
                ${icon(flags.isCompleted ? "rotateCcw" : "checkCircle", "w-4 h-4")}
                <span>${flags.isCompleted ? "Mark as Incomplete" : "Mark as Completed"}</span>
               </button>`
            : ""
        }
      </div>

      ${
        !hasPrereqEdges
          ? `<div class="p-4 sm:p-5">
               <div class="rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B]/60 px-3.5 py-3 text-xs sm:text-[13px] text-[#475569] dark:text-[#CBD5E1] flex items-start gap-2 leading-relaxed">
                 ${icon("info", "w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5")}
                 <span>The BSEEE V3 sheet does not list prerequisites, so none are enforced for EEE.</span>
               </div>
             </div>`
          : `<div class="p-4 sm:p-5 space-y-2.5">
               <div class="flex items-center justify-between">
                 <h4 class="font-heading text-sm font-semibold text-[#DC2626] dark:text-[#FCA5A5] flex items-center gap-1.5">
                   ${icon("shieldAlert", "w-4 h-4")}
                   <span>Hard Prerequisites (HP)</span>
                 </h4>
                 <span class="font-mono text-[13px] tabular-nums ${
                   course.hp.length > 0 &&
                   course.hp.every((id) => isCourseDone(id, configState))
                     ? "text-[#15803D] dark:text-[#4ADE80] font-semibold"
                     : "text-[#64748B] dark:text-[#94A3B8]"
                 }">${
                   course.hp.length > 0
                     ? `${course.hp.filter((id) => isCourseDone(id, configState)).length}/${course.hp.length} met`
                     : "0"
                 }</span>
               </div>
               ${renderNodeLinks(course.hp, "No hard prerequisites required.", "hp")}
             </div>

             <div class="p-4 sm:p-5 space-y-2.5">
               <div class="flex items-center justify-between">
                 <h4 class="font-heading text-sm font-semibold text-[#B45309] dark:text-[#FBBF24] flex items-center gap-1.5">
                   ${icon("gitBranch", "w-4 h-4")}
                   <span>Soft Prerequisites (SP)</span>
                 </h4>
                 <span class="font-mono text-[13px] tabular-nums text-[#64748B] dark:text-[#94A3B8]">${course.sp.length}</span>
               </div>
               ${renderNodeLinks(course.sp, "No soft prerequisites recommended.", "sp")}
             </div>

             <div class="p-4 sm:p-5 space-y-3">
               <div class="flex items-center justify-between">
                 <h4 class="font-heading text-sm font-semibold text-[#4F46E5] dark:text-[#A5B4FC] flex items-center gap-1.5">
                   ${icon("unlock", "w-4 h-4")}
                   <span>Unlocked By This Course</span>
                 </h4>
                 <span class="font-mono text-[13px] tabular-nums text-[#64748B] dark:text-[#94A3B8]">${(course.unlocksHp?.length || 0) + (course.unlocksSp?.length || 0)}</span>
               </div>
               ${
                 course.unlocksHp?.length
                   ? `<div>
                       <div class="text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">Hard-Prerequisite Dependents</div>
                       ${renderNodeLinks(course.unlocksHp, "", "unlock")}
                      </div>`
                   : ""
               }
               ${
                 course.unlocksSp?.length
                   ? `<div>
                       <div class="text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">Soft-Prerequisite Dependents</div>
                       ${renderNodeLinks(course.unlocksSp, "", "unlock")}
                      </div>`
                   : ""
               }
               ${
                 !course.unlocksHp?.length && !course.unlocksSp?.length
                   ? `<p class="text-sm text-[#64748B] dark:text-[#94A3B8]">No downstream courses depend on this node.</p>`
                   : ""
               }
             </div>`
      }
    </div>
  `;
}

export function renderProgramHeaderStrip({
  appState,
  sequence,
  metrics,
  creditSummary,
}) {
  const usesPlacement = majorUsesPlacementChoice(appState.major);
  const placementOptions = usesPlacement
    ? getPlacementsForMajor(appState.major)
        .map(
          (p) =>
            `<option value="${p}" ${p === appState.placement ? "selected" : ""}>${escapeHtml(PLACEMENT_LABELS[p])}</option>`,
        )
        .join("")
    : "";

  return `
    <section aria-label="Academic Progress Summary" class="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#334155] rounded-2xl shadow-[var(--shadow-card)] overflow-hidden flex flex-col">
      <!-- Top Program Banner -->
      <div class="px-5 py-5 sm:px-6 flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#334155]" title="${escapeHtml(creditSummary.subNote)}">
        <div class="flex-1 min-w-0">
          <div class="font-heading text-[17px] leading-snug font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
            ${escapeHtml(sequence.programTitle)}
          </div>
          <div class="font-mono text-xs sm:text-[13px] text-[#64748B] dark:text-[#94A3B8] mt-1 flex flex-wrap items-center gap-1.5">
            <span>Total</span>
            <span aria-hidden="true">·</span>
            <span class="font-bold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">${metrics.totalTrackable} Courses</span>
          </div>
        </div>
        <span class="w-1.5 h-7 rounded-full bg-[#4F46E5] dark:bg-[#818CF8] shrink-0" aria-hidden="true"></span>
      </div>

      <!-- Bottom Controls & Stats Row -->
      <div class="min-w-0 px-4 sm:px-5 py-4 flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-3.5 lg:gap-4">
        <div class="flex flex-wrap items-center gap-3 min-w-0">
          <div role="group" aria-label="Degree Program"
            class="inline-flex items-center rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F5F7FB] dark:bg-[#1E293B]/65 p-1">
            ${MAJOR_LIST.map((m) => {
              const active = m === appState.major;
              return `<button type="button" data-action="set-major" data-major="${m}"
                aria-pressed="${active ? "true" : "false"}"
                class="min-h-[44px] min-w-[56px] px-3.5 py-2 text-sm rounded-md transition-all whitespace-nowrap cursor-pointer inline-flex items-center justify-center ${
                  active
                    ? "bg-[#2563EB] text-white font-semibold shadow-sm"
                    : "bg-transparent text-[#475569] hover:text-[#172B4D] hover:bg-white/70 dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] dark:hover:bg-[#334155]/45 font-medium"
                }">${m}</button>`;
            }).join("")}
          </div>

          ${
            usesPlacement
              ? `<label class="sr-only" for="roadmapPlacementSelect">Placement Combination</label>
                 <select id="roadmapPlacementSelect" data-action="select-placement-dropdown"
                   class="ui-input min-h-[44px] px-3 py-2 text-sm font-mono font-medium rounded-lg cursor-pointer max-w-full">
                   ${placementOptions}
                 </select>`
              : ""
          }
        </div>

        <div class="w-full lg:w-auto lg:ml-auto flex flex-wrap items-center justify-between sm:justify-start lg:justify-end gap-x-4 gap-y-2.5 lg:gap-3.5 xl:gap-6 text-[13px] sm:text-sm min-w-0">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 lg:gap-3.5 xl:gap-6">
            <div class="flex items-center gap-1.5 whitespace-nowrap">
              <span class="font-medium text-[#64748B] dark:text-[#94A3B8]">Completed</span>
              <span class="font-mono font-bold tabular-nums text-[#15803D] dark:text-[#34D399]">${metrics.completedCount}</span>
            </div>
            <div class="flex items-center gap-1.5 whitespace-nowrap">
              <span class="font-medium text-[#64748B] dark:text-[#94A3B8]">Remaining</span>
              <span class="font-mono font-bold tabular-nums text-[#172B4D] dark:text-[#F1F5F9]">${metrics.remainingCount}</span>
            </div>
            <div class="flex items-center gap-1.5 whitespace-nowrap">
              <span class="font-medium text-[#64748B] dark:text-[#94A3B8]">Available</span>
              <span class="font-mono font-bold tabular-nums text-[#4F46E5] dark:text-[#818CF8]">${metrics.recommendedNext.length}</span>
            </div>
          </div>

          <div class="flex items-center gap-3.5 xl:gap-6 shrink-0">
            <div class="flex items-center gap-2.5">
              <div class="w-24 h-2 bg-[#E2E8F0] dark:bg-[#1E293B] rounded-full overflow-hidden">
                <div class="h-full ${metrics.pct === 100 ? "bg-[#16A34A] dark:bg-[#22C55E]" : "bg-[#2563EB] dark:bg-[#60A5FA]"} transition-all duration-300 rounded-full" style="width: ${metrics.pct}%"></div>
              </div>
              <span class="font-mono font-bold tabular-nums text-[#172B4D] dark:text-[#F1F5F9]">${metrics.pct}%</span>
            </div>

            <button type="button" data-action="open-reset-dialog"
              title="Reset completion progress for current track"
              class="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-rose-500/40 bg-rose-500/[0.06] text-rose-600 hover:bg-rose-500/[0.12] dark:border-rose-400/40 dark:bg-rose-500/[0.08] dark:text-rose-400 dark:hover:bg-rose-500/[0.16] transition-colors cursor-pointer whitespace-nowrap">
              ${icon("rotateCcw", "w-4 h-4")}
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderRoadmapView({
  appState,
  sequence,
  configState,
  uiState,
}) {
  const metrics = computeSequenceMetrics(sequence, configState);
  const creditSummary = computeSequenceCreditSummary(sequence);
  const hasPrereqEdges = Boolean(
    sequence.hasPrerequisites ??
      Object.values(sequence.courseMap || {}).some(
        (c) => (c.hp && c.hp.length > 0) || (c.sp && c.sp.length > 0),
      ),
  );
  const {
    selectedCourseId,
    hoveredCourseId,
    searchQuery,
    stateFilter,
    showAllLines,
    showAllRecommended,
    roadmapZoom = 1,
  } = uiState;
  const zoomPct = Math.round(roadmapZoom * 100);

  const focusCourseId = selectedCourseId || hoveredCourseId;
  const selectedCourse = selectedCourseId
    ? sequence.courseMap[selectedCourseId]
    : null;

  // 1. Compact Academic Progress Summary Strip
  const progressStripHtml = renderProgramHeaderStrip({
    appState,
    sequence,
    metrics,
    creditSummary,
  });

  // 2. Recommended Next Courses (compact strip above roadmap)
  const recList = metrics.recommendedNext;
  const visibleRecs = showAllRecommended ? recList : recList.slice(0, 6);

  const recommendedCardsHtml =
    recList.length === 0
      ? `<div class="text-sm text-[#64748B] dark:text-[#94A3B8] py-2">
           All prerequisite-eligible courses in this curriculum sequence are marked completed.
         </div>`
      : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          ${visibleRecs
            .map((course) => {
              const cat = getCategoryMeta(course.cat);
              const display = getCourseDisplayCode(course, configState.text);
              const missingSp = (course.sp || []).filter(
                (pid) => !isCourseDone(pid, configState),
              );
              const hpDoneText = !hasPrereqEdges
                ? `Listed in Sem ${course.semester}`
                : course.hp && course.hp.length > 0
                  ? `HP met (${course.hpLabel || course.hp.join("+")})`
                  : "No HP required";
              const isSelected = selectedCourseId === course.id;

              return `
                <div class="rounded-lg border ${
                  isSelected
                    ? "border-2 border-[#2563EB] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E293B] ring-2 ring-[#2563EB]/20"
                    : "border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B]/65 hover:border-[#6366F1] dark:hover:border-[#818CF8]"
                } p-3 flex flex-col justify-between gap-2 transition-all">
                  <div class="flex items-start justify-between gap-2 min-w-0">
                    <button type="button" data-action="inspect-recommended" data-course-id="${escapeHtml(course.id)}"
                      class="text-left min-w-0 flex-1 cursor-pointer">
                      <div class="flex items-center justify-between gap-1.5">
                        <span class="font-heading text-[15px] font-semibold text-[#172B4D] dark:text-[#F1F5F9] truncate">${escapeHtml(display)}</span>
                        <span class="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] shrink-0">Sem ${escapeHtml(course.semester)}</span>
                      </div>
                      <div class="text-xs sm:text-[13px] ${cat.accentText} font-semibold truncate mt-0.5">
                        ${escapeHtml(cat.label)}
                      </div>
                    </button>
                    <label class="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 cursor-pointer shrink-0">
                      <input type="checkbox"
                        data-action="toggle-course"
                        data-course-id="${escapeHtml(course.id)}"
                        aria-label="Mark ${escapeHtml(display)} as completed"
                        class="w-4 h-4 rounded accent-[#16A34A] dark:accent-[#22C55E] cursor-pointer" />
                    </label>
                  </div>

                  <div class="space-y-1 text-xs leading-snug">
                    <div class="${hasPrereqEdges ? "text-[#15803D] dark:text-[#4ADE80]" : "text-[#64748B] dark:text-[#94A3B8]"} font-medium inline-flex items-center gap-1 max-w-full">
                      ${hasPrereqEdges ? icon("check", "w-3.5 h-3.5 shrink-0") : ""}
                      <span class="truncate">${escapeHtml(hpDoneText)}</span>
                    </div>
                    ${
                      missingSp.length > 0
                        ? `<div class="text-[#B45309] dark:text-[#FBBF24] font-medium flex items-center gap-1 max-w-full">
                            ${icon("alertTriangle", "w-3.5 h-3.5 shrink-0")}
                            <span class="truncate">SP advisory: ${escapeHtml(missingSp.join(", "))}</span>
                           </div>`
                        : ""
                    }
                  </div>
                </div>
              `;
            })
            .join("")}
         </div>`;

  const recommendedSectionHtml = `
    <section aria-label="Recommended Next Courses" class="ui-surface p-4 sm:p-5 space-y-3.5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#172B4D] dark:text-[#F1F5F9]">Recommended Next Courses</h2>
            <span class="font-mono text-sm font-semibold tabular-nums text-[#4F46E5] dark:text-[#818CF8]">(${recList.length} available)</span>
          </div>
          <p class="text-sm sm:text-[15px] text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
            ${
              hasPrereqEdges
                ? "Eligible options whose hard prerequisites are completed — consider alongside your semester plan and any soft prerequisite advisories."
                : "Courses from the BSEEE V3 sequence not yet marked completed."
            }
          </p>
        </div>
        ${
          recList.length > 6
            ? `<button type="button" data-action="toggle-show-all-rec"
                class="min-h-[44px] inline-flex items-center px-2.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap self-start sm:self-auto cursor-pointer">
                ${showAllRecommended ? "Show fewer" : `Show all ${recList.length} options`}
               </button>`
            : ""
        }
      </div>
      ${recommendedCardsHtml}
    </section>
  `;

  // 3. Interactive Visual Course Roadmap
  const rowsHtml = sequence.semesters
    .map((semEntry) => {
      const visibleCourses =
        stateFilter === "all"
          ? semEntry.courses
          : semEntry.courses.filter((c) => {
              const flags = getCourseStateFlags(
                c,
                sequence,
                configState,
                focusCourseId,
              );
              if (stateFilter === "available") return flags.isReady;
              if (stateFilter === "completed") return flags.isCompleted;
              if (stateFilter === "locked") return flags.isLocked;
              return true;
            });

      if (visibleCourses.length === 0) return "";

      const semMetric = metrics.semesters.find((s) => s.sem === semEntry.sem) || {
        total: 0,
        done: 0,
        remaining: 0,
        pct: 0,
      };

      const isSemComplete = semMetric.total > 0 && semMetric.done === semMetric.total;
      const isSemInProgress = !isSemComplete && semMetric.done > 0;

      return `
        <div id="sem-anchor-${escapeHtml(semEntry.sem)}" class="relative z-10 flex items-stretch gap-2.5 sm:gap-3">
          <!-- Slim Semester Rail Marker with live semester progress -->
          <div class="w-20 sm:w-24 shrink-0 rounded-lg border ${
            isSemComplete
              ? "bg-[#16A34A]/10 dark:bg-[#16A34A]/15 border-[#16A34A]/45 dark:border-[#22C55E]/50 text-[#14532D] dark:text-[#DCFCE7]"
              : isSemInProgress
                ? "bg-[#2563EB]/8 dark:bg-[#2563EB]/15 border-[#2563EB]/35 dark:border-[#60A5FA]/40 text-[#172B4D] dark:text-[#F1F5F9]"
                : semEntry.isRS
                  ? "bg-amber-50/80 dark:bg-[#D97706]/15 border-[#D97706]/40 dark:border-[#F59E0B]/45 text-[#78350F] dark:text-[#FEF3C7]"
                  : "bg-white dark:bg-[#111C2E] border-[#E2E8F0] dark:border-[#334155] text-[#172B4D] dark:text-[#F1F5F9]"
          } flex flex-col items-center justify-center text-center px-2 py-2.5 gap-1.5 shadow-[var(--shadow-card)]">
            <div>
              <span class="block text-[11px] font-medium uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">Sem</span>
              <span class="font-mono text-[13px] sm:text-sm font-semibold leading-tight">${escapeHtml(semEntry.sem)}</span>
              ${
                semEntry.isRS
                  ? `<span class="block text-[10px] font-medium text-[#B45309] dark:text-[#FBBF24] leading-tight mt-0.5">Residential Semester</span>`
                  : ""
              }
            </div>
            <div class="w-full space-y-1 pt-1.5 border-t border-[#E2E8F0] dark:border-[#334155]">
              <div class="font-mono text-xs font-semibold tabular-nums leading-none">
                ${semMetric.done}/${semMetric.total}
              </div>
              <div class="w-full h-1.5 bg-[#E2E8F0] dark:bg-[#1E293B] rounded-full overflow-hidden">
                <div class="h-full ${isSemComplete ? "bg-[#16A34A] dark:bg-[#22C55E]" : "bg-[#2563EB] dark:bg-[#60A5FA]"} transition-all duration-300 rounded-full" style="width: ${semMetric.pct}%"></div>
              </div>
              <div class="font-mono text-[11px] tabular-nums text-[#64748B] dark:text-[#94A3B8] leading-none">
                ${semMetric.pct}% · ${semMetric.remaining} left
              </div>
            </div>
          </div>

          <!-- Connected Course Nodes (supports up to 6 cards per row on desktop, 1 col on 360px) -->
          <div class="flex-1 grid ${
            visibleCourses.length >= 6
              ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6"
              : "grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5"
          } gap-2.5 min-w-0">
            ${visibleCourses
              .map((course) =>
                renderRoadmapNode(
                  course,
                  sequence,
                  configState,
                  focusCourseId,
                  searchQuery,
                ),
              )
              .join("")}
          </div>
        </div>
      `;
    })
    .join("");

  const stateFilterOptions = [
    { id: "all", label: "All Courses" },
    { id: "available", label: "Available to Take" },
    { id: "completed", label: "Completed" },
    ...(hasPrereqEdges ? [{ id: "locked", label: "Locked" }] : []),
  ]
    .map(
      (opt) =>
        `<option value="${opt.id}" ${stateFilter === opt.id ? "selected" : ""}>${opt.label}</option>`,
    )
    .join("");

  const roadmapContainerHtml = `
    <section aria-label="Interactive Course Roadmap" class="ui-surface overflow-hidden">
      <!-- Roadmap Toolbar & Legend -->
      <div class="px-4 py-3.5 border-b border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] space-y-3">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 class="font-heading text-xl sm:text-[24px] font-semibold tracking-[-0.015em] text-[#172B4D] dark:text-[#F1F5F9]">
              Course Sequence Roadmap
            </h2>
            <span class="text-sm text-[#64748B] dark:text-[#94A3B8]">
              ${
                hasPrereqEdges
                  ? "Hover or select any node to trace HP, SP, and unlocked courses"
                  : "Select any node to inspect course details or customize GenEd / Elective codes"
              }
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="relative w-full sm:w-56">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8] pointer-events-none">
                ${icon("search", "w-4 h-4")}
              </span>
              <input type="search" id="courseSearchInput" data-action="search-courses"
                value="${escapeHtml(searchQuery)}"
                placeholder="Find course (${escapeHtml(sequence.programMeta?.searchPlaceholder || "e.g. CSE420")})..."
                aria-label="Search course roadmap"
                class="ui-input min-h-[44px] w-full pl-9 pr-3 py-2 text-sm rounded-lg" />
            </div>

            <select data-action="filter-state" aria-label="Filter roadmap status"
              class="ui-input min-h-[44px] px-3 py-2 text-sm font-medium rounded-lg cursor-pointer">
              ${stateFilterOptions}
            </select>

            <div role="group" aria-label="Roadmap zoom controls" class="inline-flex items-center rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F5F7FB] dark:bg-[#1E293B] overflow-hidden">
              <button type="button" data-action="roadmap-zoom-out"
                aria-label="Zoom out roadmap"
                title="Zoom out"
                ${roadmapZoom <= 0.7 ? "disabled" : ""}
                class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9] hover:bg-white dark:hover:bg-[#334155]/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors">
                −
              </button>
              <button type="button" data-action="roadmap-zoom-reset"
                aria-label="Reset roadmap zoom to 100%"
                title="Reset zoom to 100%"
                class="min-h-[44px] px-2.5 inline-flex items-center justify-center font-mono text-xs font-semibold tabular-nums border-x border-[#E2E8F0] dark:border-[#334155] text-[#172B4D] dark:text-[#F1F5F9] hover:bg-white dark:hover:bg-[#334155]/60 cursor-pointer transition-colors">
                ${zoomPct}%
              </button>
              <button type="button" data-action="roadmap-zoom-in"
                aria-label="Zoom in roadmap"
                title="Zoom in"
                ${roadmapZoom >= 1.45 ? "disabled" : ""}
                class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9] hover:bg-white dark:hover:bg-[#334155]/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors">
                +
              </button>
            </div>

            ${
              hasPrereqEdges
                ? `<button type="button" data-action="toggle-all-lines"
                    class="hidden md:inline-flex items-center min-h-[44px] px-3.5 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      showAllLines
                        ? "ui-btn-primary font-semibold"
                        : "ui-btn-secondary"
                    }">
                    ${showAllLines ? "Hide All Lines" : "Show All Lines"}
                  </button>`
                : ""
            }

            ${
              selectedCourseId
                ? `<button type="button" data-action="clear-selection"
                    class="min-h-[44px] px-3 py-2 text-sm font-medium rounded-lg border border-[#D97706]/40 dark:border-[#F59E0B]/40 bg-[#D97706]/10 dark:bg-[#D97706]/20 text-[#B45309] dark:text-[#FBBF24] hover:bg-[#D97706]/15 whitespace-nowrap cursor-pointer transition-colors">
                    Reset Selection
                   </button>`
                : ""
            }
          </div>
        </div>

        <!-- Compact Category & Dependency Key (Line patterns + icons, never color alone) -->
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-2.5 border-t border-[#E2E8F0] dark:border-[#334155] text-[13px] text-[#475569] dark:text-[#CBD5E1]">
          <div class="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#2563EB] dark:bg-[#60A5FA]"></span>Program Core</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#4F46E5] dark:bg-[#818CF8]"></span>School Core</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#D97706] dark:bg-[#FBBF24]"></span>GenEd</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#0D9488] dark:bg-[#2DD4BF]"></span>Elective</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#7C3AED] dark:bg-[#A78BFA]"></span>${sequence.major === "EEE" ? "Thesis / Project" : "Thesis / Milestone"}</span>
          </div>
          <div class="flex flex-wrap items-center gap-x-3.5 gap-y-1 font-medium">
            <span class="inline-flex items-center gap-1 text-[#4F46E5] dark:text-[#A5B4FC]">${icon("unlock", "w-3.5 h-3.5")} Available</span>
            <span class="inline-flex items-center gap-1 text-[#15803D] dark:text-[#4ADE80]">${icon("checkCircle", "w-3.5 h-3.5")} Completed</span>
            ${
              hasPrereqEdges
                ? `<span class="inline-flex items-center gap-1.5 text-[#DC2626] dark:text-[#FCA5A5]">
                    <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true" class="shrink-0">
                      <line x1="1" y1="5" x2="17" y2="5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                      <path d="M15,1.5 L21,5 L15,8.5 Z" fill="currentColor" />
                    </svg>
                    <span>HP (Solid)</span>
                  </span>
                  <span class="inline-flex items-center gap-1.5 text-[#B45309] dark:text-[#FBBF24]">
                    <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true" class="shrink-0">
                      <line x1="1" y1="5" x2="17" y2="5" stroke="currentColor" stroke-width="2.2" stroke-dasharray="4,3" stroke-linecap="round" />
                      <path d="M15,1.5 L21,5 L15,8.5 Z" fill="currentColor" />
                    </svg>
                    <span>SP (Dashed)</span>
                  </span>
                  <span class="inline-flex items-center gap-1.5 text-[#4F46E5] dark:text-[#A5B4FC]">
                    <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true" class="shrink-0">
                      <line x1="1" y1="5" x2="13" y2="5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                      <path d="M11,1.5 L17,5 L11,8.5 Z" fill="currentColor" />
                    </svg>
                    <span>Unlocks</span>
                  </span>`
                : ""
            }
          </div>
        </div>
        ${
          !hasPrereqEdges
            ? `<div data-v3-prereq-notice="true" class="rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B]/60 px-3.5 py-2.5 text-xs sm:text-[13px] text-[#475569] dark:text-[#CBD5E1] flex items-center gap-2">
                 ${icon("info", "w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0")}
                 <span>The BSEEE V3 sheet does not list prerequisites, so none are enforced for EEE.</span>
               </div>`
            : ""
        }
      </div>

      <!-- Unified Connected Roadmap Scroll / Pinch / Pan Viewport -->
      <div id="roadmapViewport" class="relative overflow-auto bg-[#F5F7FB] dark:bg-[#0B1220]/70 max-h-[82vh] sm:max-h-none">
        <div id="roadmapScaleSizer" class="relative min-w-full">
          <div id="roadmapCanvas" class="relative p-3 sm:p-4 space-y-3.5" style="transform: scale(${roadmapZoom});">
            <svg id="roadmapLines" class="hidden md:block absolute inset-0 pointer-events-none z-0"></svg>
            ${
              rowsHtml ||
              `<div class="py-10 text-center text-[15px] text-[#64748B] dark:text-[#94A3B8]">
                No courses match the current status filter.
               </div>`
            }
          </div>
        </div>
      </div>
    </section>
  `;

  return `
    <div class="space-y-4">
      ${progressStripHtml}
      ${recommendedSectionHtml}

      ${
        selectedCourse
          ? `<div class="xl:hidden bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#2563EB]/40 dark:border-[#60A5FA]/40 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
               <div class="min-w-0">
                 <span class="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] block">Selected Course</span>
                 <span class="font-heading text-[15px] font-semibold text-[#172B4D] dark:text-[#F1F5F9] truncate block">${escapeHtml(getCourseDisplayCode(selectedCourse, configState.text))}</span>
               </div>
               <div class="flex items-center gap-2 shrink-0">
                 <button type="button" data-action="open-detail-modal"
                   class="ui-btn-primary min-h-[44px] px-3.5 py-2 text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer">
                   Course Details
                 </button>
                 <button type="button" data-action="clear-selection"
                   class="ui-btn-secondary min-h-[44px] px-3.5 py-2 text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer">
                   Reset
                 </button>
               </div>
             </div>`
          : ""
      }

      <div class="${selectedCourse ? "grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 items-start" : ""}">
        <div class="min-w-0">
          ${roadmapContainerHtml}
        </div>

        ${
          selectedCourse
            ? `<aside aria-label="Course Details" class="hidden xl:block xl:sticky xl:top-20 ui-surface overflow-hidden">
                <div class="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#334155] bg-[#172B4D] dark:bg-[#1E293B] text-white flex items-center justify-between">
                  <h2 class="font-heading text-sm font-semibold text-white">Course Details</h2>
                  <span class="w-2 h-2 rounded-full bg-[#60A5FA] dark:bg-[#818CF8]" aria-hidden="true"></span>
                </div>
                ${renderCourseDetailsPanel({
                  course: selectedCourse,
                  sequence,
                  configState,
                  isModal: false,
                })}
               </aside>`
            : ""
        }
      </div>
    </div>
  `;
}

/**
 * Updates roadmap node visual classes and status footers in-place on hover
 * without tearing down DOM or interrupting input focus.
 */
export function syncRoadmapFocusDOM({
  sequence,
  configState,
  focusCourseId,
  searchQuery,
}) {
  const canvas = document.getElementById("roadmapCanvas");
  if (!canvas || !sequence) return;

  const hasFocus = Boolean(focusCourseId && sequence.courseMap[focusCourseId]);
  const hasSearch = (searchQuery || "").trim().length > 0;

  canvas.querySelectorAll("[data-course-card]").forEach((el) => {
    const cid = el.dataset.courseCard;
    const course = sequence.courseMap[cid];
    if (!course) return;

    const cat = getCategoryMeta(course.cat);
    const flags = getCourseStateFlags(course, sequence, configState, focusCourseId);
    const isSearchMatch = matchesSearchQuery(course, searchQuery, configState);
    const nodeClasses = getNodeVisualClasses(
      flags,
      cat,
      hasFocus,
      isSearchMatch,
      hasSearch,
    );

    el.className = `roadmap-node relative min-w-0 rounded-lg ${nodeClasses} p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA]`;
    el.setAttribute("aria-pressed", flags.isSelected ? "true" : "false");

    const statusSlot = el.querySelector("[data-status-slot]");
    if (statusSlot) {
      statusSlot.innerHTML = renderStatusFooter(flags, course, sequence, configState);
    }
  });
}
