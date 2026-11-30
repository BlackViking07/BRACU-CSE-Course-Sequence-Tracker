import {
  MAJOR_LIST,
  PLACEMENT_LABELS,
  PLACEMENT_LIST,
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
    return `${base} border-2 border-[#002147] dark:border-white ring-2 ring-[#0EA5E9]/35 dark:ring-blue-400/35 shadow-sm z-20`;
  }
  if (flags.isHpOfSelected) {
    return `${base} border-2 border-rose-600 dark:border-rose-400 ring-2 ring-rose-500/20 z-10`;
  }
  if (flags.isSpOfSelected) {
    return `${base} border-2 border-dashed border-amber-500 dark:border-amber-400 ring-2 ring-amber-500/20 z-10`;
  }
  if (flags.isUnlockedHpBySelected || flags.isUnlockedSpBySelected) {
    return `${base} border-2 border-emerald-600 dark:border-emerald-400 ring-2 ring-emerald-500/20 z-10`;
  }

  if (hasFocus && !flags.isRelatedToFocus) {
    return `${base} ${cat.nodeBorder} roadmap-node-dimmed`;
  }

  if (flags.isCompleted) {
    return `bg-emerald-50/75 dark:bg-emerald-950/35 border border-[#10B981]/55 dark:border-emerald-500 border-t-2 border-t-[#10B981] dark:border-t-emerald-400`;
  }

  if (flags.isReady) {
    return `${base} border border-[#00529B] dark:border-2 dark:border-blue-400 ring-1 ring-[#0EA5E9]/25 dark:ring-0`;
  }

  return `bg-[#F8FAFC] dark:bg-slate-900 ${cat.topStripe} ${cat.nodeBorder}`;
}

function renderStatusFooter(flags, course, sequence, configState) {
  if (flags.isSelected) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-[#002147] dark:text-blue-300 leading-snug">
      ${icon("focus", "w-3.5 h-3.5 shrink-0")}
      <span>Selected</span>
    </span>`;
  }
  if (flags.isHpOfSelected) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300 leading-snug">
      ${icon("shieldAlert", "w-3.5 h-3.5 shrink-0")}
      <span>Hard Prereq</span>
    </span>`;
  }
  if (flags.isSpOfSelected) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300 leading-snug">
      ${icon("gitBranch", "w-3.5 h-3.5 shrink-0")}
      <span>Soft Prereq</span>
    </span>`;
  }
  if (flags.isUnlockedHpBySelected || flags.isUnlockedSpBySelected) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 leading-snug">
      ${icon("arrowDownRight", "w-3.5 h-3.5 shrink-0")}
      <span>${flags.isUnlockedHpBySelected ? "Unlocks (HP)" : "Unlocks (SP)"}</span>
    </span>`;
  }
  if (flags.isCompleted) {
    return `<span class="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 dark:text-emerald-300 leading-snug">
      ${icon("checkCircle", "w-3.5 h-3.5 shrink-0")}
      <span>${flags.isWaived ? "Waived" : "Completed"}</span>
    </span>`;
  }
  if (flags.isReady) {
    return `<span class="inline-flex items-center gap-1 text-xs font-semibold text-[#00529B] dark:text-blue-300 leading-snug">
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

  return `<span class="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] dark:text-slate-400 truncate leading-snug" title="Locked — complete ${escapeHtml(missingNames)} first">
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
      class="roadmap-node relative rounded-md ${nodeClasses} p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] dark:focus-visible:ring-blue-600">

      <!-- Top row: Category label + Completion Checkbox -->
      <div class="flex items-start justify-between gap-1.5 min-w-0">
        <span class="text-[11px] sm:text-xs font-medium ${cat.accentText} leading-tight truncate">
          ${escapeHtml(cat.label)}
        </span>
        ${
          flags.isWaived
            ? `<span class="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">WAIVED</span>`
            : `<label class="inline-flex items-center justify-center cursor-pointer min-w-[44px] min-h-[44px] -m-2.5 shrink-0" data-stop-card-select="true">
                <input type="checkbox"
                  data-action="toggle-course"
                  data-course-id="${escapeHtml(course.id)}"
                  ${flags.isCompleted ? "checked" : ""}
                  aria-label="Mark ${escapeHtml(displayCode)} as completed"
                  class="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-emerald-600 accent-[#10B981] dark:accent-emerald-600 cursor-pointer" />
               </label>`
        }
      </div>

      <!-- Course Code / Inline Editable Input -->
      <div class="min-w-0">
        ${
          course.editable
            ? `<div class="text-xs font-medium text-[#64748B] dark:text-slate-400 leading-snug mb-1">${escapeHtml(slotTitle)}</div>
               <input type="text"
                 data-action="edit-course-code"
                 data-course-id="${escapeHtml(course.id)}"
                 data-stop-card-select="true"
                 value="${escapeHtml(customVal)}"
                 placeholder="${course.cat === "elective" ? "CSE ___" : "GenEd code"}"
                 aria-label="Custom course code for ${escapeHtml(course.code)}"
                 class="w-full px-2 py-1 text-[13px] font-mono font-medium rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:border-[#0EA5E9]" />`
            : `<div class="font-heading text-[15px] sm:text-base font-semibold tracking-tight ${
                flags.isCompleted
                  ? "text-emerald-900 dark:text-emerald-200"
                  : flags.isLocked
                    ? "text-[#475569] dark:text-white"
                    : "text-[#0F172A] dark:text-white"
              } leading-snug break-words min-w-0">
                ${escapeHtml(course.code)}
               </div>`
        }
        ${
          course.isMilestone || course.isOptionalDeferred || course.credits === 0
            ? `<div class="text-xs text-[#64748B] dark:text-slate-400 leading-snug mt-0.5">${escapeHtml(formatCreditsLabel(course))}</div>`
            : ""
        }
      </div>

      <!-- HP / SP line + Readiness Status -->
      <div class="pt-1.5 border-t border-[#E2E8F0] dark:border-slate-800/80 space-y-1 min-w-0">
        ${
          hpText || spText
            ? `<div class="text-xs leading-snug text-[#334155] dark:text-slate-400 font-mono truncate">
                ${hpText ? `<span class="font-semibold text-rose-700 dark:text-rose-400">HP:</span> ${escapeHtml(hpText)}` : ""}
                ${hpText && spText ? ` · ` : ""}
                ${spText ? `<span class="font-semibold text-amber-700 dark:text-amber-400">SP:</span> ${escapeHtml(spText)}` : ""}
               </div>`
            : ""
        }

        <div data-status-slot="true" class="flex items-center justify-between gap-1 min-w-0">
          ${renderStatusFooter(flags, course, sequence, configState)}
        </div>

        ${
          flags.hasSoftWarning
            ? `<div class="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 leading-snug min-w-0 max-w-full">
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

  const renderNodeLinks = (ids, emptyText, tone) => {
    if (!ids || ids.length === 0) {
      return `<p class="text-sm text-[#64748B] dark:text-slate-400">${escapeHtml(emptyText)}</p>`;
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
                ? "border-rose-200 dark:border-rose-900/60 hover:border-rose-400"
                : tone === "sp"
                  ? "border-amber-200 dark:border-amber-900/60 hover:border-amber-400"
                  : "border-[#E2E8F0] dark:border-emerald-900/60 hover:border-[#0EA5E9]";

            return `
              <button type="button" data-action="select-course" data-course-id="${escapeHtml(id)}"
                class="w-full text-left px-3 py-2.5 rounded-md border ${borderTone} bg-[#F8FAFC] dark:bg-slate-800/50 flex items-center justify-between gap-2 transition-colors cursor-pointer">
                <div class="min-w-0">
                  <div class="font-heading text-[15px] font-semibold text-[#0F172A] dark:text-slate-100 truncate">${escapeHtml(targetCode)}</div>
                  <div class="text-[13px] text-[#64748B] dark:text-slate-400">Semester ${escapeHtml(target.semester)}</div>
                </div>
                <span class="inline-flex items-center gap-1 text-[13px] font-medium shrink-0 ${
                  done
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-[#334155] dark:text-slate-300"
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
      ? "bg-emerald-50/85 dark:bg-emerald-950/40 border-[#10B981]/45 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200"
      : explanation.statusTone === "locked"
        ? "bg-[#F8FAFC] dark:bg-rose-950/40 border-[#E2E8F0] dark:border-rose-800 text-[#0F172A] dark:text-rose-200"
        : "bg-sky-50/75 dark:bg-blue-950/40 border-[#0EA5E9]/45 dark:border-blue-800 text-[#002147] dark:text-blue-200";

  return `
    <div class="divide-y divide-[#E2E8F0] dark:divide-slate-800">
      <div class="p-4 sm:p-5 space-y-3.5">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="text-[13px] font-medium ${cat.accentText}">
              ${escapeHtml(cat.label)} · Semester ${escapeHtml(course.semester)}
            </div>
            <h3 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white mt-0.5 break-words">
              ${escapeHtml(displayCode)}
            </h3>
            ${
              course.editable && displayCode !== course.code
                ? `<div class="text-[13px] text-[#64748B] dark:text-slate-400 mt-0.5">Slot: ${escapeHtml(course.code)}</div>`
                : ""
            }
          </div>
          ${
            isModal
              ? `<button type="button" data-action="close-detail-modal" aria-label="Close course details"
                  class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white cursor-pointer shrink-0">
                  ${icon("close", "w-4 h-4")}
                 </button>`
              : `<button type="button" data-action="clear-selection"
                  class="min-h-[44px] px-2 inline-flex items-center text-[13px] font-medium text-[#00529B] hover:underline dark:text-slate-400 dark:hover:text-white whitespace-nowrap cursor-pointer shrink-0">
                  Reset Selection
                 </button>`
          }
        </div>

        <!-- Availability / Lock Explanation -->
        <div class="p-3.5 rounded-md border text-sm leading-relaxed ${statusBannerStyle}">
          <div class="font-semibold flex items-center gap-2">
            ${icon(
              explanation.statusTone === "completed"
                ? "checkCircle"
                : explanation.statusTone === "locked"
                  ? "lock"
                  : "unlock",
              `w-4 h-4 shrink-0 ${
                explanation.statusTone === "locked"
                  ? "text-rose-600 dark:text-rose-400"
                  : explanation.statusTone === "completed"
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-[#00529B] dark:text-blue-400"
              }`,
            )}
            <span>${escapeHtml(explanation.availabilityText)}</span>
          </div>
          ${
            explanation.spWarningText
              ? `<div class="mt-2 pt-2 border-t border-current/15 text-[13px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                  ${icon("alertTriangle", "w-4 h-4 shrink-0 mt-0.5")}
                  <span>${escapeHtml(explanation.spWarningText)}</span>
                 </div>`
              : ""
          }
        </div>

        <div class="text-sm text-[#64748B] dark:text-slate-400 flex items-center justify-between gap-2">
          <span>Credit Metadata</span>
          <span class="font-medium text-[#0F172A] dark:text-slate-200">${escapeHtml(formatCreditsLabel(course))}</span>
        </div>

        ${
          course.editable
            ? `<div>
                <label for="detailCustomCode-${escapeHtml(course.id)}" class="block text-[13px] font-medium text-[#334155] dark:text-slate-300 mb-1.5">
                  Custom Course Code
                </label>
                <input type="text"
                  id="detailCustomCode-${escapeHtml(course.id)}"
                  data-action="edit-course-code"
                  data-course-id="${escapeHtml(course.id)}"
                  value="${escapeHtml(configState.text?.[course.id] ?? "")}"
                  placeholder="${course.cat === "elective" ? "e.g. CSE425" : "e.g. SOC101"}"
                  class="w-full px-3 py-2 text-[15px] font-mono rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#0EA5E9]" />
               </div>`
            : ""
        }

        ${
          !flags.isWaived
            ? `<button type="button"
                data-action="toggle-course-btn"
                data-course-id="${escapeHtml(course.id)}"
                data-next-done="${flags.isCompleted ? "false" : "true"}"
                class="w-full py-2.5 px-3.5 rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  flags.isCompleted
                    ? "border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-700"
                    : "bg-[#00529B] text-white hover:bg-[#003F7A] dark:bg-blue-600 dark:hover:bg-blue-500"
                }">
                ${icon(flags.isCompleted ? "rotateCcw" : "checkCircle", "w-4 h-4")}
                <span>${flags.isCompleted ? "Mark as Incomplete" : "Mark as Completed"}</span>
               </button>`
            : ""
        }
      </div>

      <div class="p-4 sm:p-5 space-y-2.5">
        <div class="flex items-center justify-between">
          <h4 class="font-heading text-sm font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
            ${icon("shieldAlert", "w-4 h-4")}
            <span>Hard Prerequisites (HP)</span>
          </h4>
          <span class="font-mono text-[13px] tabular-nums ${
            course.hp.length > 0 &&
            course.hp.every((id) => isCourseDone(id, configState))
              ? "text-emerald-700 dark:text-emerald-400 font-semibold"
              : "text-[#64748B]"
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
          <h4 class="font-heading text-sm font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            ${icon("gitBranch", "w-4 h-4")}
            <span>Soft Prerequisites (SP)</span>
          </h4>
          <span class="font-mono text-[13px] tabular-nums text-[#64748B]">${course.sp.length}</span>
        </div>
        ${renderNodeLinks(course.sp, "No soft prerequisites recommended.", "sp")}
      </div>

      <div class="p-4 sm:p-5 space-y-3">
        <div class="flex items-center justify-between">
          <h4 class="font-heading text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            ${icon("unlock", "w-4 h-4")}
            <span>Unlocked By This Course</span>
          </h4>
          <span class="font-mono text-[13px] tabular-nums text-[#64748B]">${(course.unlocksHp?.length || 0) + (course.unlocksSp?.length || 0)}</span>
        </div>
        ${
          course.unlocksHp?.length
            ? `<div>
                <div class="text-[13px] font-medium text-[#64748B] dark:text-slate-400 mb-1.5">Hard-Prerequisite Dependents</div>
                ${renderNodeLinks(course.unlocksHp, "", "unlock")}
               </div>`
            : ""
        }
        ${
          course.unlocksSp?.length
            ? `<div>
                <div class="text-[13px] font-medium text-[#64748B] dark:text-slate-400 mb-1.5">Soft-Prerequisite Dependents</div>
                ${renderNodeLinks(course.unlocksSp, "", "unlock")}
               </div>`
            : ""
        }
        ${
          !course.unlocksHp?.length && !course.unlocksSp?.length
            ? `<p class="text-sm text-[#64748B] dark:text-slate-400">No downstream courses depend on this node.</p>`
            : ""
        }
      </div>
    </div>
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
  const placementOptions = PLACEMENT_LIST.map(
    (p) =>
      `<option value="${p}" ${p === appState.placement ? "selected" : ""}>${escapeHtml(PLACEMENT_LABELS[p])}</option>`,
  ).join("");

  const progressStripHtml = `
    <section aria-label="Academic Progress Summary" class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden flex flex-col xl:flex-row">
      <!-- Dark Terminal Slate Identity & Total Curriculum Readout -->
      <div class="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 xl:min-w-[360px] flex flex-wrap items-center justify-between gap-3 border-b xl:border-b-0 xl:border-r border-slate-800 dark:bg-slate-950" title="${escapeHtml(creditSummary.subNote)}">
        <div class="min-w-0">
          <div class="font-heading text-sm font-semibold text-white truncate">
            ${escapeHtml(sequence.programTitle)}
          </div>
          <div class="font-mono text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-1.5">
            <span>Total</span>
            <span class="text-slate-500" aria-hidden="true">·</span>
            <span class="font-semibold tabular-nums text-[#38BDF8]">${metrics.totalTrackable} Courses</span>
            <span class="text-slate-500" aria-hidden="true">·</span>
            <span class="tabular-nums ${
              creditSummary.status === "verified"
                ? "font-semibold text-[#38BDF8]"
                : creditSummary.status === "unverified"
                  ? "text-amber-300"
                  : "text-slate-300"
            }">${escapeHtml(creditSummary.compactLabel)}</span>
          </div>
        </div>
        <span class="w-1.5 h-6 rounded-[1px] bg-[#0EA5E9] hidden sm:block shrink-0" aria-hidden="true"></span>
      </div>

      <!-- Controls & Live Completion Metrics -->
      <div class="flex-1 px-4 sm:px-5 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2.5">
          <div class="inline-flex rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 overflow-hidden">
            ${MAJOR_LIST.map((m) => {
              const active = m === appState.major;
              return `<button type="button" data-action="set-major" data-major="${m}"
                class="min-h-[44px] px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#002147] text-white dark:bg-blue-600 font-semibold"
                    : "bg-transparent text-[#334155] hover:bg-white hover:text-[#0F172A] dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }">${m}</button>`;
            }).join("")}
          </div>

          <label class="sr-only" for="roadmapPlacementSelect">Placement Combination</label>
          <select id="roadmapPlacementSelect" data-action="select-placement-dropdown"
            class="min-h-[44px] px-3 py-2 text-sm font-mono font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#0EA5E9] cursor-pointer max-w-full">
            ${placementOptions}
          </select>
        </div>

        <div class="flex flex-wrap items-center gap-3.5 sm:gap-5 text-[13px] sm:text-sm">
          <div class="flex items-center gap-1.5">
            <span class="font-medium text-[#475569] dark:text-slate-400">Completed</span>
            <span class="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">${metrics.completedCount}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="font-medium text-[#475569] dark:text-slate-400">Remaining</span>
            <span class="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">${metrics.remainingCount}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="font-medium text-[#475569] dark:text-slate-400">Available</span>
            <span class="font-mono font-semibold tabular-nums text-[#00529B] dark:text-blue-400">${metrics.recommendedNext.length}</span>
          </div>
          <div class="flex items-center gap-2 min-w-[130px]">
            <div class="flex-1 h-2 bg-[#F1F5F9] dark:bg-slate-800 rounded-sm overflow-hidden">
              <div class="h-full bg-[#10B981] dark:bg-emerald-500 transition-all duration-300" style="width: ${metrics.pct}%"></div>
            </div>
            <span class="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">${metrics.pct}%</span>
          </div>
          <button type="button" data-action="open-reset-dialog"
            title="Reset completion progress for current track"
            class="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium rounded-md border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-transparent text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer">
            ${icon("rotateCcw", "w-3.5 h-3.5")}
            <span>Reset</span>
          </button>
        </div>
      </div>
    </section>
  `;

  // 2. Recommended Next Courses (compact strip above roadmap)
  const recList = metrics.recommendedNext;
  const visibleRecs = showAllRecommended ? recList : recList.slice(0, 6);

  const recommendedCardsHtml =
    recList.length === 0
      ? `<div class="text-sm text-[#64748B] dark:text-slate-400 py-2">
           All prerequisite-eligible courses in this curriculum sequence are marked completed.
         </div>`
      : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
          ${visibleRecs
            .map((course) => {
              const cat = getCategoryMeta(course.cat);
              const display = getCourseDisplayCode(course, configState.text);
              const missingSp = (course.sp || []).filter(
                (pid) => !isCourseDone(pid, configState),
              );
              const hpDoneText =
                course.hp && course.hp.length > 0
                  ? `HP met (${course.hpLabel || course.hp.join("+")})`
                  : "No HP required";
              const isSelected = selectedCourseId === course.id;

              return `
                <div class="rounded-md border ${
                  isSelected
                    ? "border-2 border-[#00529B] dark:border-blue-400 bg-sky-50/45 dark:bg-blue-950/40 ring-1 ring-[#0EA5E9]/25 dark:ring-0"
                    : "border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-[#0EA5E9] dark:hover:border-blue-400"
                } p-3 flex flex-col justify-between gap-2 transition-colors">
                  <div class="flex items-start justify-between gap-2 min-w-0">
                    <button type="button" data-action="inspect-recommended" data-course-id="${escapeHtml(course.id)}"
                      class="text-left min-w-0 flex-1 cursor-pointer">
                      <div class="flex items-center justify-between gap-1.5">
                        <span class="font-heading text-[15px] font-semibold text-[#0F172A] dark:text-white truncate">${escapeHtml(display)}</span>
                        <span class="font-mono text-xs text-[#64748B] dark:text-slate-400 shrink-0">Sem ${escapeHtml(course.semester)}</span>
                      </div>
                      <div class="text-xs sm:text-[13px] ${cat.accentText} font-medium truncate mt-0.5">
                        ${escapeHtml(cat.label)}
                      </div>
                    </button>
                    <label class="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 cursor-pointer shrink-0">
                      <input type="checkbox"
                        data-action="toggle-course"
                        data-course-id="${escapeHtml(course.id)}"
                        aria-label="Mark ${escapeHtml(display)} as completed"
                        class="w-4 h-4 rounded accent-[#10B981] dark:accent-emerald-600 cursor-pointer" />
                    </label>
                  </div>

                  <div class="space-y-1 text-xs leading-snug">
                    <div class="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1 max-w-full">
                      ${icon("check", "w-3.5 h-3.5 shrink-0")}
                      <span class="truncate">${escapeHtml(hpDoneText)}</span>
                    </div>
                    ${
                      missingSp.length > 0
                        ? `<div class="text-amber-700 dark:text-amber-400 font-medium flex items-center gap-1 max-w-full">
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
    <section aria-label="Recommended Next Courses" class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-3.5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">Recommended Next Courses</h2>
            <span class="font-mono text-sm font-medium tabular-nums text-[#00529B] dark:text-blue-400">(${recList.length} available)</span>
          </div>
          <p class="text-sm sm:text-[15px] text-[#334155] dark:text-slate-400 mt-1 leading-relaxed">
            Eligible options whose hard prerequisites are completed — consider alongside your semester plan and any soft prerequisite advisories.
          </p>
        </div>
        ${
          recList.length > 6
            ? `<button type="button" data-action="toggle-show-all-rec"
                class="min-h-[44px] inline-flex items-center px-2 text-sm font-medium text-[#00529B] hover:text-[#003F7A] dark:text-blue-400 hover:underline whitespace-nowrap self-start sm:self-auto cursor-pointer">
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

      return `
        <div id="sem-anchor-${escapeHtml(semEntry.sem)}" class="relative z-10 flex items-stretch gap-2.5 sm:gap-3">
          <!-- Slim Semester Rail Marker with live semester progress -->
          <div class="w-20 sm:w-24 shrink-0 rounded-md border ${
            semMetric.total > 0 && semMetric.done === semMetric.total
              ? "bg-emerald-50/85 dark:bg-emerald-950/35 border-[#10B981]/50 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200"
              : semEntry.isRS
                ? "bg-amber-50/75 dark:bg-amber-950/35 border-amber-300/80 dark:border-amber-700 text-amber-950 dark:text-amber-200"
                : "bg-white dark:bg-slate-800/80 border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200"
          } flex flex-col items-center justify-center text-center px-2 py-2.5 gap-1.5">
            <div>
              <span class="block text-[11px] font-medium uppercase tracking-wider text-[#64748B] dark:text-current/75">Sem</span>
              <span class="font-mono text-[13px] sm:text-sm font-semibold leading-tight">${escapeHtml(semEntry.sem)}</span>
            </div>
            <div class="w-full space-y-1 pt-1.5 border-t border-[#E2E8F0] dark:border-current/15">
              <div class="font-mono text-xs font-semibold tabular-nums leading-none">
                ${semMetric.done}/${semMetric.total}
              </div>
              <div class="w-full h-1.5 bg-[#F1F5F9] dark:bg-slate-700/80 rounded-full overflow-hidden">
                <div class="h-full bg-[#10B981] dark:bg-emerald-400 transition-all duration-300" style="width: ${semMetric.pct}%"></div>
              </div>
              <div class="font-mono text-[11px] tabular-nums text-[#64748B] dark:text-current/85 leading-none">
                ${semMetric.pct}% · ${semMetric.remaining} left
              </div>
            </div>
          </div>

          <!-- Connected Course Nodes -->
          <div class="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2.5 min-w-0">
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
    { id: "locked", label: "Locked" },
  ]
    .map(
      (opt) =>
        `<option value="${opt.id}" ${stateFilter === opt.id ? "selected" : ""}>${opt.label}</option>`,
    )
    .join("");

  const roadmapContainerHtml = `
    <section aria-label="Interactive Course Roadmap" class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
      <!-- Roadmap Toolbar & Legend -->
      <div class="px-4 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-800/35 space-y-3">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 class="font-heading text-xl sm:text-[24px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
              Course Sequence Roadmap
            </h2>
            <span class="text-sm text-[#64748B] dark:text-slate-400">
              Hover or select any node to trace HP, SP, and unlocked courses
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="relative flex-1 min-w-[180px] sm:flex-initial sm:w-56">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569] dark:text-slate-400 pointer-events-none">
                ${icon("search", "w-4 h-4")}
              </span>
              <input type="search" id="courseSearchInput" data-action="search-courses"
                value="${escapeHtml(searchQuery)}"
                placeholder="Find course (e.g. CSE420)..."
                aria-label="Search course roadmap"
                class="min-h-[44px] w-full pl-9 pr-3 py-2 text-sm rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#0EA5E9]" />
            </div>

            <select data-action="filter-state" aria-label="Filter roadmap status"
              class="min-h-[44px] px-3 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#0EA5E9] cursor-pointer">
              ${stateFilterOptions}
            </select>

            <div role="group" aria-label="Roadmap zoom controls" class="inline-flex items-center rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 overflow-hidden">
              <button type="button" data-action="roadmap-zoom-out"
                aria-label="Zoom out roadmap"
                title="Zoom out"
                ${roadmapZoom <= 0.7 ? "disabled" : ""}
                class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-sm font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">
                −
              </button>
              <button type="button" data-action="roadmap-zoom-reset"
                aria-label="Reset roadmap zoom to 100%"
                title="Reset zoom to 100%"
                class="min-h-[44px] px-2.5 inline-flex items-center justify-center font-mono text-xs font-semibold tabular-nums border-x border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 cursor-pointer">
                ${zoomPct}%
              </button>
              <button type="button" data-action="roadmap-zoom-in"
                aria-label="Zoom in roadmap"
                title="Zoom in"
                ${roadmapZoom >= 1.45 ? "disabled" : ""}
                class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-sm font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">
                +
              </button>
            </div>

            <button type="button" data-action="toggle-all-lines"
              class="hidden md:inline-flex items-center min-h-[44px] px-3 py-2 text-sm font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                showAllLines
                  ? "bg-[#00529B] text-white border-[#00529B] dark:bg-blue-600 dark:border-blue-600"
                  : "bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC] hover:border-[#00529B] dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700"
              }">
              ${showAllLines ? "Hide All Lines" : "Show All Lines"}
            </button>

            ${
              selectedCourseId
                ? `<button type="button" data-action="clear-selection"
                    class="min-h-[44px] px-3 py-2 text-sm font-medium rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 hover:bg-amber-100 whitespace-nowrap cursor-pointer">
                    Reset Selection
                   </button>`
                : ""
            }
          </div>
        </div>

        <!-- Compact Category & Dependency Key (Line patterns + icons, never color alone) -->
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-2.5 border-t border-[#E2E8F0] dark:border-slate-800 text-[13px] text-[#334155] dark:text-slate-300">
          <div class="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#002147] dark:bg-slate-300"></span>Program Core</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#00529B] dark:bg-blue-400"></span>School Core</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-amber-500"></span>GenEd</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#0EA5E9] dark:bg-emerald-600"></span>Elective</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-[#EC008C] dark:bg-rose-600"></span>Thesis / Milestone</span>
          </div>
          <div class="flex flex-wrap items-center gap-x-3.5 gap-y-1 font-medium">
            <span class="inline-flex items-center gap-1 text-[#00529B] dark:text-blue-300">${icon("unlock", "w-3.5 h-3.5")} Available</span>
            <span class="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">${icon("checkCircle", "w-3.5 h-3.5")} Completed</span>
            <span class="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
              <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true" class="shrink-0">
                <line x1="1" y1="5" x2="17" y2="5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                <path d="M15,1.5 L21,5 L15,8.5 Z" fill="currentColor" />
              </svg>
              <span>HP (Solid)</span>
            </span>
            <span class="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true" class="shrink-0">
                <line x1="1" y1="5" x2="17" y2="5" stroke="currentColor" stroke-width="2.2" stroke-dasharray="4,3" stroke-linecap="round" />
                <path d="M15,1.5 L21,5 L15,8.5 Z" fill="currentColor" />
              </svg>
              <span>SP (Dashed)</span>
            </span>
            <span class="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true" class="shrink-0">
                <line x1="1" y1="5" x2="13" y2="5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                <path d="M11,1.5 L17,5 L11,8.5 Z" fill="currentColor" />
              </svg>
              <span>Unlocks</span>
            </span>
          </div>
        </div>
      </div>

      <!-- Unified Connected Roadmap Scroll / Pinch / Pan Viewport -->
      <div id="roadmapViewport" class="relative overflow-auto bg-[#F8FAFC] dark:bg-slate-950/40 max-h-[82vh] sm:max-h-none">
        <div id="roadmapScaleSizer" class="relative min-w-full">
          <div id="roadmapCanvas" class="relative p-3 sm:p-4 space-y-3.5" style="transform: scale(${roadmapZoom});">
            <svg id="roadmapLines" class="hidden md:block absolute inset-0 pointer-events-none z-0"></svg>
            ${
              rowsHtml ||
              `<div class="py-10 text-center text-[15px] text-[#475569] dark:text-slate-400">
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
          ? `<div class="xl:hidden bg-sky-50/90 dark:bg-blue-950/50 border border-[#0EA5E9]/45 dark:border-blue-800 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3">
               <div class="min-w-0">
                 <span class="text-xs font-medium text-[#00529B] dark:text-blue-300 block">Selected Course</span>
                 <span class="font-heading text-[15px] font-semibold text-[#0F172A] dark:text-white truncate block">${escapeHtml(getCourseDisplayCode(selectedCourse, configState.text))}</span>
               </div>
               <div class="flex items-center gap-2 shrink-0">
                 <button type="button" data-action="open-detail-modal"
                   class="min-h-[44px] px-3.5 py-2 text-sm font-medium rounded-md bg-[#00529B] text-white dark:bg-blue-600 whitespace-nowrap cursor-pointer">
                   Course Details
                 </button>
                 <button type="button" data-action="clear-selection"
                   class="min-h-[44px] px-3.5 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-200 whitespace-nowrap cursor-pointer">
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
            ? `<aside aria-label="Course Details" class="hidden xl:block xl:sticky xl:top-20 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
                <div class="px-4 py-3 border-b border-[#001633] bg-[#002147] text-white dark:border-slate-800 dark:bg-slate-800/40 flex items-center justify-between">
                  <h2 class="font-heading text-sm font-semibold text-white dark:text-slate-100">Course Details</h2>
                  <span class="w-2 h-2 rounded-[1px] bg-[#0EA5E9] dark:bg-blue-400" aria-hidden="true"></span>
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

    el.className = `roadmap-node relative rounded-md ${nodeClasses} p-2.5 sm:p-3 flex flex-col justify-between gap-2 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] dark:focus-visible:ring-blue-600`;
    el.setAttribute("aria-pressed", flags.isSelected ? "true" : "false");

    const statusSlot = el.querySelector("[data-status-slot]");
    if (statusSlot) {
      statusSlot.innerHTML = renderStatusFooter(flags, course, sequence, configState);
    }
  });
}

