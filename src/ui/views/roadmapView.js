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
    return `${base} border-2 border-[#0f2447] dark:border-white ring-2 ring-blue-600/30 dark:ring-blue-400/35 shadow-md z-20`;
  }
  if (flags.isHpOfSelected) {
    return `${base} border-2 border-rose-600 dark:border-rose-400 ring-2 ring-rose-500/20 shadow-sm z-10`;
  }
  if (flags.isSpOfSelected) {
    return `${base} border-2 border-dashed border-amber-600 dark:border-amber-400 ring-2 ring-amber-500/20 shadow-sm z-10`;
  }
  if (flags.isUnlockedHpBySelected || flags.isUnlockedSpBySelected) {
    return `${base} border-2 border-emerald-600 dark:border-emerald-400 ring-2 ring-emerald-500/20 shadow-sm z-10`;
  }

  if (hasFocus && !flags.isRelatedToFocus) {
    return `${base} ${cat.nodeBorder} roadmap-node-dimmed`;
  }

  if (flags.isCompleted) {
    return `bg-emerald-50/85 dark:bg-emerald-950/35 border border-emerald-600 dark:border-emerald-500 border-t-2 border-t-emerald-600 dark:border-t-emerald-400`;
  }

  if (flags.isReady) {
    return `${base} border-2 border-blue-600 dark:border-blue-400 shadow-sm`;
  }

  return `${base} ${cat.nodeBorder} opacity-90`;
}

function renderStatusFooter(flags, course, sequence, configState) {
  if (flags.isSelected) {
    return `<span class="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#0f2447] dark:text-blue-300">
      ${icon("focus", "w-3 h-3")}
      <span>Selected</span>
    </span>`;
  }
  if (flags.isHpOfSelected) {
    return `<span class="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-700 dark:text-rose-300">
      ${icon("shieldAlert", "w-3 h-3")}
      <span>Hard Prereq</span>
    </span>`;
  }
  if (flags.isSpOfSelected) {
    return `<span class="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
      ${icon("gitBranch", "w-3 h-3")}
      <span>Soft Prereq</span>
    </span>`;
  }
  if (flags.isUnlockedHpBySelected || flags.isUnlockedSpBySelected) {
    return `<span class="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
      ${icon("arrowDownRight", "w-3 h-3")}
      <span>${flags.isUnlockedHpBySelected ? "Unlocks (HP)" : "Unlocks (SP)"}</span>
    </span>`;
  }
  if (flags.isCompleted) {
    return `<span class="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300">
      ${icon("checkCircle", "w-3 h-3")}
      <span>${flags.isWaived ? "Waived" : "Completed"}</span>
    </span>`;
  }
  if (flags.isReady) {
    return `<span class="inline-flex items-center gap-1 text-[10.5px] font-bold text-blue-700 dark:text-blue-300">
      ${icon("unlock", "w-3 h-3")}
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

  return `<span class="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-600 dark:text-slate-400 truncate" title="Locked — complete ${escapeHtml(missingNames)} first">
    ${icon("lock", "w-3 h-3 shrink-0")}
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
      class="roadmap-node relative rounded-md ${nodeClasses} px-2.5 py-2 flex flex-col justify-between gap-1.5 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">

      <!-- Top row: Category micro-label + Completion Checkbox -->
      <div class="flex items-start justify-between gap-1.5">
        <span class="text-[10px] font-semibold uppercase tracking-wider ${cat.accentText} leading-tight truncate">
          ${escapeHtml(cat.label)}
        </span>
        ${
          flags.isWaived
            ? `<span class="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400">WAIVED</span>`
            : `<label class="inline-flex items-center cursor-pointer p-0.5 -m-0.5 shrink-0" data-stop-card-select="true">
                <input type="checkbox"
                  data-action="toggle-course"
                  data-course-id="${escapeHtml(course.id)}"
                  ${flags.isCompleted ? "checked" : ""}
                  aria-label="Mark ${escapeHtml(displayCode)} as completed"
                  class="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-emerald-600 accent-emerald-600 cursor-pointer" />
               </label>`
        }
      </div>

      <!-- Course Code / Inline Editable Input -->
      <div>
        ${
          course.editable
            ? `<div class="text-[10px] font-medium text-slate-600 dark:text-slate-400 leading-tight mb-1">${escapeHtml(slotTitle)}</div>
               <input type="text"
                 data-action="edit-course-code"
                 data-course-id="${escapeHtml(course.id)}"
                 data-stop-card-select="true"
                 value="${escapeHtml(customVal)}"
                 placeholder="${course.cat === "elective" ? "CSE ___" : "GenEd code"}"
                 aria-label="Custom course code for ${escapeHtml(course.code)}"
                 class="w-full px-1.5 py-0.5 text-xs font-mono font-semibold rounded border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600" />`
            : `<div class="font-mono text-xs sm:text-[13px] font-bold tracking-tight ${
                flags.isCompleted
                  ? "text-emerald-900 dark:text-emerald-200"
                  : "text-slate-900 dark:text-white"
              } leading-snug break-words">
                ${escapeHtml(course.code)}
               </div>`
        }
        ${
          course.isMilestone || course.isOptionalDeferred || course.credits === 0
            ? `<div class="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">${escapeHtml(formatCreditsLabel(course))}</div>`
            : ""
        }
      </div>

      <!-- HP / SP line + Readiness Status -->
      <div class="pt-1 border-t border-slate-200/70 dark:border-slate-800/80 space-y-1">
        ${
          hpText || spText
            ? `<div class="text-[10px] leading-tight text-slate-600 dark:text-slate-400 font-mono truncate">
                ${hpText ? `<span class="font-bold text-rose-700 dark:text-rose-400">HP:</span> ${escapeHtml(hpText)}` : ""}
                ${hpText && spText ? ` · ` : ""}
                ${spText ? `<span class="font-bold text-amber-700 dark:text-amber-400">SP:</span> ${escapeHtml(spText)}` : ""}
               </div>`
            : ""
        }

        <div data-status-slot="true" class="flex items-center justify-between gap-1">
          ${renderStatusFooter(flags, course, sequence, configState)}
        </div>

        ${
          flags.hasSoftWarning
            ? `<div class="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-400 leading-tight">
                ${icon("alertTriangle", "w-3 h-3 shrink-0")}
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
      return `<p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(emptyText)}</p>`;
    }
    return `
      <div class="space-y-1.5">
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
                  : "border-emerald-200 dark:border-emerald-900/60 hover:border-emerald-400";

            return `
              <button type="button" data-action="select-course" data-course-id="${escapeHtml(id)}"
                class="w-full text-left px-3 py-2 rounded-md border ${borderTone} bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-2 transition-colors cursor-pointer">
                <div class="min-w-0">
                  <div class="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(targetCode)}</div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Semester ${escapeHtml(target.semester)}</div>
                </div>
                <span class="inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                  done
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-slate-600 dark:text-slate-300"
                }">
                  ${icon(done ? "checkCircle" : "chevronRight", "w-3.5 h-3.5")}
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
      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
      : explanation.statusTone === "locked"
        ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200"
        : "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200";

  return `
    <div class="divide-y divide-slate-200 dark:divide-slate-800">
      <div class="p-4 sm:p-5 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="text-[11px] font-semibold uppercase tracking-wider ${cat.accentText}">
              ${escapeHtml(cat.label)} · Semester ${escapeHtml(course.semester)}
            </div>
            <h3 class="text-lg sm:text-xl font-mono font-bold text-slate-900 dark:text-white mt-0.5 break-words">
              ${escapeHtml(displayCode)}
            </h3>
            ${
              course.editable && displayCode !== course.code
                ? `<div class="text-xs text-slate-500 dark:text-slate-400">Slot: ${escapeHtml(course.code)}</div>`
                : ""
            }
          </div>
          ${
            isModal
              ? `<button type="button" data-action="close-detail-modal" aria-label="Close course details"
                  class="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer shrink-0">
                  ${icon("close", "w-4 h-4")}
                 </button>`
              : `<button type="button" data-action="clear-selection"
                  class="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white whitespace-nowrap cursor-pointer shrink-0">
                  Reset Selection
                 </button>`
          }
        </div>

        <!-- Availability / Lock Explanation -->
        <div class="p-3 rounded-md border text-xs leading-relaxed ${statusBannerStyle}">
          <div class="font-semibold flex items-center gap-1.5">
            ${icon(
              explanation.statusTone === "completed"
                ? "checkCircle"
                : explanation.statusTone === "locked"
                  ? "lock"
                  : "unlock",
              "w-3.5 h-3.5 shrink-0",
            )}
            <span>${escapeHtml(explanation.availabilityText)}</span>
          </div>
          ${
            explanation.spWarningText
              ? `<div class="mt-2 pt-2 border-t border-current/15 text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                  ${icon("alertTriangle", "w-3.5 h-3.5 shrink-0 mt-0.5")}
                  <span>${escapeHtml(explanation.spWarningText)}</span>
                 </div>`
              : ""
          }
        </div>

        <div class="text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between">
          <span>Credit Metadata</span>
          <span class="font-medium text-slate-800 dark:text-slate-200">${escapeHtml(formatCreditsLabel(course))}</span>
        </div>

        ${
          course.editable
            ? `<div>
                <label for="detailCustomCode-${escapeHtml(course.id)}" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Custom Course Code
                </label>
                <input type="text"
                  id="detailCustomCode-${escapeHtml(course.id)}"
                  data-action="edit-course-code"
                  data-course-id="${escapeHtml(course.id)}"
                  value="${escapeHtml(configState.text?.[course.id] ?? "")}"
                  placeholder="${course.cat === "elective" ? "e.g. CSE425" : "e.g. SOC101"}"
                  class="w-full px-3 py-1.5 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600" />
               </div>`
            : ""
        }

        ${
          !flags.isWaived
            ? `<button type="button"
                data-action="toggle-course-btn"
                data-course-id="${escapeHtml(course.id)}"
                data-next-done="${flags.isCompleted ? "false" : "true"}"
                class="w-full py-2 px-3 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  flags.isCompleted
                    ? "border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                    : "bg-[#0f2447] text-white hover:bg-[#17366a] dark:bg-blue-600 dark:hover:bg-blue-500"
                }">
                ${icon(flags.isCompleted ? "rotateCcw" : "checkCircle", "w-4 h-4")}
                <span>${flags.isCompleted ? "Mark as Incomplete" : "Mark as Completed"}</span>
               </button>`
            : ""
        }
      </div>

      <div class="p-4 sm:p-5 space-y-2">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
            ${icon("shieldAlert", "w-3.5 h-3.5")}
            <span>Hard Prerequisites (HP)</span>
          </h4>
          <span class="font-mono text-xs tabular-nums ${
            course.hp.length > 0 &&
            course.hp.every((id) => isCourseDone(id, configState))
              ? "text-emerald-700 dark:text-emerald-400 font-semibold"
              : "text-slate-500"
          }">${
            course.hp.length > 0
              ? `${course.hp.filter((id) => isCourseDone(id, configState)).length}/${course.hp.length} met`
              : "0"
          }</span>
        </div>
        ${renderNodeLinks(course.hp, "No hard prerequisites required.", "hp")}
      </div>

      <div class="p-4 sm:p-5 space-y-2">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            ${icon("gitBranch", "w-3.5 h-3.5")}
            <span>Soft Prerequisites (SP)</span>
          </h4>
          <span class="font-mono text-xs tabular-nums text-slate-500">${course.sp.length}</span>
        </div>
        ${renderNodeLinks(course.sp, "No soft prerequisites recommended.", "sp")}
      </div>

      <div class="p-4 sm:p-5 space-y-2.5">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            ${icon("unlock", "w-3.5 h-3.5")}
            <span>Unlocked By This Course</span>
          </h4>
          <span class="font-mono text-xs tabular-nums text-slate-500">${(course.unlocksHp?.length || 0) + (course.unlocksSp?.length || 0)}</span>
        </div>
        ${
          course.unlocksHp?.length
            ? `<div>
                <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Hard-Prerequisite Dependents</div>
                ${renderNodeLinks(course.unlocksHp, "", "unlock")}
               </div>`
            : ""
        }
        ${
          course.unlocksSp?.length
            ? `<div>
                <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Soft-Prerequisite Dependents</div>
                ${renderNodeLinks(course.unlocksSp, "", "unlock")}
               </div>`
            : ""
        }
        ${
          !course.unlocksHp?.length && !course.unlocksSp?.length
            ? `<p class="text-xs text-slate-500 dark:text-slate-400">No downstream courses depend on this node.</p>`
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
  } = uiState;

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
    <section aria-label="Academic Progress Summary" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <div class="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden">
          ${MAJOR_LIST.map((m) => {
            const active = m === appState.major;
            return `<button type="button" data-action="set-major" data-major="${m}"
              class="px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-[#0f2447] text-white dark:bg-blue-600"
                  : "bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }">${m}</button>`;
          }).join("")}
        </div>

        <label class="sr-only" for="roadmapPlacementSelect">Placement Combination</label>
        <select id="roadmapPlacementSelect" data-action="select-placement-dropdown"
          class="px-2.5 py-1 text-xs font-mono font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-600 cursor-pointer">
          ${placementOptions}
        </select>

        <span class="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
          ${escapeHtml(sequence.programTitle)}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-3.5 sm:gap-5 text-xs">
        <div class="flex items-center gap-1.5" title="${escapeHtml(creditSummary.subNote)}">
          <span class="text-slate-500 dark:text-slate-400">Total</span>
          <span class="font-mono font-bold tabular-nums text-slate-900 dark:text-white">${metrics.totalTrackable} Courses</span>
          <span class="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
          <span class="font-medium tabular-nums ${
            creditSummary.status === "verified"
              ? "font-mono font-bold text-slate-900 dark:text-white"
              : creditSummary.status === "unverified"
                ? "text-amber-700 dark:text-amber-400"
                : "text-slate-500 dark:text-slate-400"
          }">${escapeHtml(creditSummary.compactLabel)}</span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="text-slate-500 dark:text-slate-400">Completed</span>
          <span class="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">${metrics.completedCount}</span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="text-slate-500 dark:text-slate-400">Remaining</span>
          <span class="font-mono font-bold tabular-nums text-slate-900 dark:text-white">${metrics.remainingCount}</span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="text-slate-500 dark:text-slate-400">Available</span>
          <span class="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">${metrics.recommendedNext.length}</span>
        </div>
        <div class="flex items-center gap-2 min-w-[125px]">
          <div class="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
            <div class="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300" style="width: ${metrics.pct}%"></div>
          </div>
          <span class="font-mono font-bold tabular-nums text-slate-900 dark:text-white">${metrics.pct}%</span>
        </div>
        <button type="button" data-action="open-reset-dialog"
          title="Reset completion progress for current track"
          class="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer">
          ${icon("rotateCcw", "w-3 h-3")}
          <span>Reset</span>
        </button>
      </div>
    </section>
  `;

  // 2. Recommended Next Courses (compact strip above roadmap)
  const recList = metrics.recommendedNext;
  const visibleRecs = showAllRecommended ? recList : recList.slice(0, 6);

  const recommendedCardsHtml =
    recList.length === 0
      ? `<div class="text-xs text-slate-500 dark:text-slate-400 py-2">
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
                    ? "border-2 border-[#0f2447] dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-blue-500 dark:hover:border-blue-400"
                } p-2.5 flex flex-col justify-between gap-2 transition-colors">
                  <div class="flex items-start justify-between gap-2">
                    <button type="button" data-action="inspect-recommended" data-course-id="${escapeHtml(course.id)}"
                      class="text-left min-w-0 flex-1 cursor-pointer">
                      <div class="flex items-center justify-between gap-1.5">
                        <span class="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(display)}</span>
                        <span class="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">Sem ${escapeHtml(course.semester)}</span>
                      </div>
                      <div class="text-[10.5px] ${cat.accentText} font-medium truncate mt-0.5">
                        ${escapeHtml(cat.label)}
                      </div>
                    </button>
                    <input type="checkbox"
                      data-action="toggle-course"
                      data-course-id="${escapeHtml(course.id)}"
                      aria-label="Mark ${escapeHtml(display)} as completed"
                      class="w-3.5 h-3.5 mt-0.5 rounded accent-emerald-600 cursor-pointer shrink-0" />
                  </div>

                  <div class="space-y-0.5 text-[10px] leading-tight">
                    <div class="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                      ${icon("check", "w-3 h-3 shrink-0")}
                      <span class="truncate">${escapeHtml(hpDoneText)}</span>
                    </div>
                    ${
                      missingSp.length > 0
                        ? `<div class="text-amber-700 dark:text-amber-400 font-medium flex items-center gap-1">
                            ${icon("alertTriangle", "w-3 h-3 shrink-0")}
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
    <section aria-label="Recommended Next Courses" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 sm:p-4 space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-sm font-bold text-slate-900 dark:text-white">Recommended Next Courses</h2>
            <span class="font-mono text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-400">(${recList.length} available)</span>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Eligible options whose hard prerequisites are completed — consider alongside your semester plan and any soft prerequisite advisories.
          </p>
        </div>
        ${
          recList.length > 6
            ? `<button type="button" data-action="toggle-show-all-rec"
                class="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap self-start sm:self-auto cursor-pointer">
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
        <div id="sem-anchor-${escapeHtml(semEntry.sem)}" class="relative z-10 flex items-stretch gap-2 sm:gap-3">
          <!-- Slim Semester Rail Marker with live semester progress -->
          <div class="w-16 sm:w-22 shrink-0 rounded-md border ${
            semMetric.total > 0 && semMetric.done === semMetric.total
              ? "bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200"
              : semEntry.isRS
                ? "bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200"
                : "bg-slate-100/90 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          } flex flex-col items-center justify-center text-center px-1.5 py-2 gap-1">
            <div>
              <span class="block text-[9px] uppercase tracking-wider opacity-70">Sem</span>
              <span class="font-mono text-xs font-bold leading-tight">${escapeHtml(semEntry.sem)}</span>
            </div>
            <div class="w-full space-y-0.5 pt-1 border-t border-current/15">
              <div class="font-mono text-[10px] font-bold tabular-nums leading-none">
                ${semMetric.done}/${semMetric.total}
              </div>
              <div class="w-full h-1 bg-slate-200/80 dark:bg-slate-700/80 rounded-full overflow-hidden">
                <div class="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300" style="width: ${semMetric.pct}%"></div>
              </div>
              <div class="font-mono text-[9.5px] tabular-nums opacity-80 leading-none">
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
    <section aria-label="Interactive Course Roadmap" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <!-- Roadmap Toolbar & Legend -->
      <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 space-y-2.5">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Course Sequence Roadmap
            </h2>
            <span class="text-xs text-slate-500 dark:text-slate-400">
              Hover or select any node to trace HP, SP, and unlocked courses
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="relative flex-1 sm:flex-initial sm:w-52">
              <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                ${icon("search", "w-3.5 h-3.5")}
              </span>
              <input type="search" id="courseSearchInput" data-action="search-courses"
                value="${escapeHtml(searchQuery)}"
                placeholder="Find course (e.g. CSE420)..."
                aria-label="Search course roadmap"
                class="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600" />
            </div>

            <select data-action="filter-state" aria-label="Filter roadmap status"
              class="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-600 cursor-pointer">
              ${stateFilterOptions}
            </select>

            <button type="button" data-action="toggle-all-lines"
              class="hidden md:inline-flex px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                showAllLines
                  ? "bg-[#0f2447] text-white border-[#0f2447] dark:bg-blue-600 dark:border-blue-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700"
              }">
              ${showAllLines ? "Hide All Lines" : "Show All Lines"}
            </button>

            ${
              selectedCourseId
                ? `<button type="button" data-action="clear-selection"
                    class="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 hover:bg-amber-100 whitespace-nowrap cursor-pointer">
                    Reset Selection
                   </button>`
                : ""
            }
          </div>
        </div>

        <!-- Compact Category & Dependency Key -->
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-slate-700 dark:bg-slate-300"></span>Program Core</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-blue-600 dark:bg-blue-400"></span>School Core</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-amber-500"></span>GenEd</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-emerald-600"></span>Elective</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-rose-600"></span>Thesis / Milestone</span>
          </div>
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
            <span class="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300">${icon("unlock", "w-3 h-3")} Available to Take</span>
            <span class="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">${icon("checkCircle", "w-3 h-3")} Completed</span>
            <span class="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">${icon("shieldAlert", "w-3 h-3")} HP (Solid)</span>
            <span class="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">${icon("gitBranch", "w-3 h-3")} SP (Dashed)</span>
          </div>
        </div>
      </div>

      <!-- Unified Connected Roadmap Canvas -->
      <div id="roadmapCanvas" class="relative p-3 sm:p-4 space-y-3.5 bg-slate-50/50 dark:bg-slate-950/40">
        <svg id="roadmapLines" class="hidden md:block absolute inset-0 pointer-events-none z-0"></svg>
        ${
          rowsHtml ||
          `<div class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No courses match the current status filter.
           </div>`
        }
      </div>
    </section>
  `;

  return `
    <div class="space-y-4">
      ${progressStripHtml}
      ${recommendedSectionHtml}

      ${
        selectedCourse
          ? `<div class="xl:hidden bg-blue-50/90 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-lg px-3.5 py-2 flex items-center justify-between gap-3">
               <div class="min-w-0">
                 <span class="text-[10.5px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">Selected Course</span>
                 <span class="font-mono text-sm font-bold text-slate-900 dark:text-white truncate block">${escapeHtml(getCourseDisplayCode(selectedCourse, configState.text))}</span>
               </div>
               <div class="flex items-center gap-2 shrink-0">
                 <button type="button" data-action="open-detail-modal"
                   class="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0f2447] text-white dark:bg-blue-600 whitespace-nowrap cursor-pointer">
                   Course Details
                 </button>
                 <button type="button" data-action="clear-selection"
                   class="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer">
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
            ? `<aside aria-label="Course Details" class="hidden xl:block xl:sticky xl:top-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between">
                  <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">Course Details</h2>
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

    el.className = `roadmap-node relative rounded-md ${nodeClasses} px-2.5 py-2 flex flex-col justify-between gap-1.5 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600`;
    el.setAttribute("aria-pressed", flags.isSelected ? "true" : "false");

    const statusSlot = el.querySelector("[data-status-slot]");
    if (statusSlot) {
      statusSlot.innerHTML = renderStatusFooter(flags, course, sequence, configState);
    }
  });
}

