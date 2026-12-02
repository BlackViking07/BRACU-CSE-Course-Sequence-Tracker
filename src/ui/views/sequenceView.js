import {
  CATEGORIES,
  MAJOR_LIST,
  PLACEMENT_LABELS,
  getPlacementsForMajor,
  majorUsesPlacementChoice,
} from "../../data/constants.js";
import { icon } from "../icons.js";
import {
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

function getCardStateVisuals(flags) {
  switch (flags.primaryState) {
    case "selected":
      return {
        cardClass:
          "border-2 border-blue-700 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-600/20 dark:ring-blue-400/25",
        badgeIcon: "focus",
        badgeText: "Selected",
        badgeClass: "text-blue-800 dark:text-blue-300 font-bold",
      };
    case "hp-prereq":
      return {
        cardClass:
          "border-2 border-rose-600 dark:border-rose-400 bg-rose-50/70 dark:bg-rose-950/35",
        badgeIcon: "shieldAlert",
        badgeText: "Hard Prereq",
        badgeClass: "text-rose-800 dark:text-rose-300 font-bold",
      };
    case "sp-prereq":
      return {
        cardClass:
          "border-2 border-dashed border-amber-600 dark:border-amber-400 bg-amber-50/70 dark:bg-amber-950/35",
        badgeIcon: "gitBranch",
        badgeText: "Soft Prereq",
        badgeClass: "text-amber-800 dark:text-amber-300 font-bold",
      };
    case "unlocked-downstream":
      return {
        cardClass:
          "border-2 border-indigo-600 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/35",
        badgeIcon: "arrowDownRight",
        badgeText: flags.isUnlockedHpBySelected ? "Unlocks (HP)" : "Unlocks (SP)",
        badgeClass: "text-indigo-800 dark:text-indigo-300 font-bold",
      };
    case "completed":
      return {
        cardClass:
          "border border-emerald-600 dark:border-emerald-500 bg-emerald-50/65 dark:bg-emerald-950/30",
        badgeIcon: "checkCircle",
        badgeText: flags.isWaived ? "Waived" : "Completed",
        badgeClass: "text-emerald-800 dark:text-emerald-300 font-semibold",
      };
    case "unlocked-ready":
      return {
        cardClass:
          "border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-blue-400",
        badgeIcon: "unlock",
        badgeText: "Ready",
        badgeClass: "text-sky-700 dark:text-sky-300 font-semibold",
      };
    default:
      return {
        cardClass:
          "border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/75 hover:border-slate-400 dark:hover:border-slate-600",
        badgeIcon: "lock",
        badgeText: "Locked",
        badgeClass: "text-slate-600 dark:text-slate-400 font-medium",
      };
  }
}

function renderCourseCard(course, sequence, configState, selectedCourseId) {
  const cat = getCategoryMeta(course.cat);
  const flags = getCourseStateFlags(
    course,
    sequence,
    configState,
    selectedCourseId,
  );
  const stateVis = getCardStateVisuals(flags);
  const displayCode = getCourseDisplayCode(course, configState.text);
  const slotTitle = getEditableSlotTitle(course);

  const hpText = course.hp?.length
    ? course.hpLabel ||
      course.hp.map((id) => sequence.courseMap[id]?.code || id).join(" + ")
    : "";
  const spText = course.sp?.length
    ? course.spLabel ||
      course.sp.map((id) => sequence.courseMap[id]?.code || id).join(" + ")
    : "";

  const customVal = configState.text?.[course.id] ?? "";
  const hasPrereqEdges = sequence.hasPrerequisites !== false;
  const creditText =
    course.isMilestone || course.isOptionalDeferred || course.credits === 0
      ? formatCreditsLabel(course)
      : "";

  return `
    <article
      data-course-card="${escapeHtml(course.id)}"
      tabindex="0"
      role="button"
      aria-pressed="${flags.isSelected ? "true" : "false"}"
      aria-label="${escapeHtml(displayCode)}, ${escapeHtml(cat.label)}, ${escapeHtml(stateVis.badgeText)}"
      class="group relative min-w-0 rounded-md ${cat.topStripe} ${stateVis.cardClass} p-3 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
      
      <!-- Top Row: Category & Completion Checkbox -->
      <div class="flex items-start justify-between gap-2">
        <span class="text-[11px] font-semibold uppercase tracking-wider ${cat.accentText} leading-tight">
          ${escapeHtml(cat.label)}
        </span>
        ${
          flags.isWaived
            ? `<span class="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">WAIVED</span>`
            : `<label class="inline-flex items-center cursor-pointer p-0.5 -m-0.5" data-stop-card-select="true">
                <input type="checkbox"
                  data-action="toggle-course"
                  data-course-id="${escapeHtml(course.id)}"
                  ${flags.isCompleted ? "checked" : ""}
                  aria-label="Mark ${escapeHtml(displayCode)} as completed"
                  class="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-emerald-600 focus:ring-blue-600 cursor-pointer accent-emerald-600" />
              </label>`
        }
      </div>

      <!-- Course Code / Editable Slot -->
      <div class="min-w-0">
        ${
          course.editable
            ? `<div class="mb-1">
                 <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-snug break-words">${escapeHtml(slotTitle)}</span>
               </div>
               <input type="text"
                 data-action="edit-course-code"
                 data-course-id="${escapeHtml(course.id)}"
                 data-stop-card-select="true"
                 value="${escapeHtml(customVal)}"
                 placeholder="${escapeHtml(getEditablePlaceholder(course, sequence.major, true))}"
                 aria-label="Custom course code for ${escapeHtml(course.code)}"
                 class="w-full px-2 py-1 text-xs font-mono font-semibold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400" />`
            : `<div class="font-mono text-sm sm:text-[15px] font-bold tracking-tight ${
                flags.isCompleted
                  ? "text-emerald-900 dark:text-emerald-200"
                  : "text-slate-900 dark:text-white"
              } leading-snug break-words">
                ${escapeHtml(course.code)}
               </div>`
        }
        ${
          creditText
            ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(creditText)}</div>`
            : ""
        }
      </div>

      <!-- Prereqs & State Row -->
      <div class="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
        ${
          hasPrereqEdges
            ? hpText || spText
              ? `<div class="text-[11px] leading-snug space-y-0.5">
                  ${
                    hpText
                      ? `<div class="text-slate-700 dark:text-slate-300">
                          <span class="font-mono font-bold text-rose-700 dark:text-rose-400">HP:</span>
                          <span class="font-mono">${escapeHtml(hpText)}</span>
                         </div>`
                      : ""
                  }
                  ${
                    spText
                      ? `<div class="text-slate-700 dark:text-slate-300">
                          <span class="font-mono font-bold text-amber-700 dark:text-amber-400">SP:</span>
                          <span class="font-mono">${escapeHtml(spText)}</span>
                         </div>`
                      : ""
                  }
                 </div>`
              : `<div class="text-[11px] text-slate-400 dark:text-slate-500">No prerequisites</div>`
            : ""
        }

        <div class="flex items-center justify-between gap-2 pt-0.5">
          <span class="inline-flex items-center gap-1 text-[11px] ${stateVis.badgeClass}">
            ${icon(stateVis.badgeIcon, "w-3.5 h-3.5")}
            <span>${escapeHtml(stateVis.badgeText)}</span>
          </span>
          ${
            flags.hasSoftWarning
              ? `<span title="Recommended soft prerequisite not completed" class="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                  ${icon("alertTriangle", "w-3 h-3")}
                  <span>SP</span>
                </span>`
              : `<span class="text-[11px] text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">Details</span>`
          }
        </div>
      </div>
    </article>
  `;
}

export function renderCourseDetailsContent({
  course,
  sequence,
  configState,
  isModal = false,
}) {
  if (!course) {
    return `
      <div class="p-6 text-center space-y-2.5">
        <div class="inline-flex items-center justify-center w-10 h-10 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 mx-auto">
          ${icon("focus", "w-5 h-5")}
        </div>
        <h3 class="text-sm font-bold text-slate-900 dark:text-white">Select a Course</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Click any course card in the semester grid to inspect its hard prerequisites, soft prerequisites, and the downstream courses it unlocks.
        </p>
      </div>
    `;
  }

  const cat = getCategoryMeta(course.cat);
  const flags = getCourseStateFlags(course, sequence, configState, course.id);
  const displayCode = getCourseDisplayCode(course, configState.text);
  const hasPrereqEdges = sequence.hasPrerequisites !== false;

  const renderLinkList = (ids, emptyLabel, tone) => {
    if (!ids || ids.length === 0) {
      return `<p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(emptyLabel)}</p>`;
    }
    return `
      <div class="space-y-1.5">
        ${ids
          .map((id) => {
            const target = sequence.courseMap[id];
            if (!target) return "";
            const done = isCourseDone(id, configState);
            const targetCode = getCourseDisplayCode(target, configState.text);
            const toneRing =
              tone === "hp"
                ? "border-rose-200 dark:border-rose-900/60 hover:border-rose-400"
                : tone === "sp"
                  ? "border-amber-200 dark:border-amber-900/60 hover:border-amber-400"
                  : "border-indigo-200 dark:border-indigo-900/60 hover:border-indigo-400";

            return `
              <button type="button" data-action="select-course" data-course-id="${escapeHtml(id)}"
                class="w-full text-left px-3 py-2 rounded-md border ${toneRing} bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-2 transition-colors cursor-pointer">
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
                  <span>${done ? "Done" : "View"}</span>
                </span>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  };

  return `
    <div class="divide-y divide-slate-200 dark:divide-slate-800">
      <!-- Header -->
      <div class="p-5 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="text-[11px] font-semibold uppercase tracking-wider ${cat.accentText}">
              ${escapeHtml(cat.label)} · Semester ${escapeHtml(course.semester)}
            </div>
            <h3 class="text-xl font-mono font-bold text-slate-900 dark:text-white mt-1 break-words">
              ${escapeHtml(displayCode)}
            </h3>
            ${
              course.editable && displayCode !== course.code
                ? `<div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Slot: ${escapeHtml(course.code)}</div>`
                : ""
            }
          </div>
          ${
            isModal
              ? `<button type="button" data-action="close-detail-modal" aria-label="Close course details"
                  class="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer">
                  ${icon("close", "w-4 h-4")}
                 </button>`
              : `<button type="button" data-action="clear-selection" aria-label="Clear selected course"
                  class="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer">
                  Clear
                 </button>`
          }
        </div>

        <!-- Metadata grid -->
        <div class="grid grid-cols-2 gap-2 pt-1 text-xs">
          <div class="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">Credit Metadata</div>
            <div class="font-medium text-slate-900 dark:text-slate-100 mt-0.5">${escapeHtml(formatCreditsLabel(course))}</div>
          </div>
          <div class="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
            <div class="text-[11px] text-slate-500 dark:text-slate-400">Current Status</div>
            <div class="font-semibold mt-0.5 ${
              flags.isCompleted
                ? "text-emerald-700 dark:text-emerald-400"
                : flags.isLocked
                  ? "text-rose-700 dark:text-rose-400"
                  : "text-sky-700 dark:text-sky-300"
            }">
              ${
                flags.isWaived
                  ? "Waived Foundation"
                  : flags.isCompleted
                    ? "Completed"
                    : flags.isLocked
                      ? "Locked (HP unmet)"
                      : "Ready to Take"
              }
            </div>
          </div>
        </div>

        ${
          course.editable
            ? `<div class="pt-1">
                <label class="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Custom Course Code
                </label>
                <input type="text"
                  data-action="edit-course-code"
                  data-course-id="${escapeHtml(course.id)}"
                  value="${escapeHtml(configState.text?.[course.id] ?? "")}"
                  placeholder="${escapeHtml(getEditablePlaceholder(course, sequence.major, false))}"
                  class="w-full px-3 py-1.5 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400" />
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

      ${
        !hasPrereqEdges
          ? `<div class="p-5">
               <div class="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                 ${icon("info", "w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5")}
                 <span>The BSEEE V3 sheet does not list prerequisites, so none are enforced for EEE.</span>
               </div>
             </div>`
          : `<!-- Hard Prerequisites -->
             <div class="p-5 space-y-2.5">
               <div class="flex items-center justify-between">
                 <h4 class="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                   ${icon("shieldAlert", "w-3.5 h-3.5")}
                   <span>Hard Prerequisites (HP)</span>
                 </h4>
                 <span class="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">${course.hp.length}</span>
               </div>
               ${renderLinkList(course.hp, "No hard prerequisites required.", "hp")}
             </div>

             <!-- Soft Prerequisites -->
             <div class="p-5 space-y-2.5">
               <div class="flex items-center justify-between">
                 <h4 class="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                   ${icon("gitBranch", "w-3.5 h-3.5")}
                   <span>Soft Prerequisites (SP)</span>
                 </h4>
                 <span class="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">${course.sp.length}</span>
               </div>
               ${renderLinkList(course.sp, "No soft prerequisites recommended.", "sp")}
             </div>

             <!-- Unlocked Downstream Courses -->
             <div class="p-5 space-y-3">
               <div class="flex items-center justify-between">
                 <h4 class="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                   ${icon("unlock", "w-3.5 h-3.5")}
                   <span>Unlocks Courses</span>
                 </h4>
                 <span class="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">${(course.unlocksHp?.length || 0) + (course.unlocksSp?.length || 0)}</span>
               </div>
               ${
                 course.unlocksHp?.length
                   ? `<div>
                       <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">Direct Hard-Prereq Dependents</div>
                       ${renderLinkList(course.unlocksHp, "", "unlock")}
                      </div>`
                   : ""
               }
               ${
                 course.unlocksSp?.length
                   ? `<div>
                       <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">Soft-Linked Dependents</div>
                       ${renderLinkList(course.unlocksSp, "", "unlock")}
                      </div>`
                   : ""
               }
               ${
                 !course.unlocksHp?.length && !course.unlocksSp?.length
                   ? `<p class="text-xs text-slate-500 dark:text-slate-400">Terminal course or slot — does not unlock further courses.</p>`
                   : ""
               }
             </div>`
      }
    </div>
  `;
}

export function renderSequenceView({
  appState,
  sequence,
  configState,
  uiState,
}) {
  const { searchQuery, categoryFilter, stateFilter, selectedCourseId } = uiState;

  const usesPlacement = majorUsesPlacementChoice(appState.major);
  const placementSelectOptions = usesPlacement
    ? getPlacementsForMajor(appState.major)
        .map((p) => {
          return `<option value="${p}" ${p === appState.placement ? "selected" : ""}>${escapeHtml(PLACEMENT_LABELS[p])}</option>`;
        })
        .join("")
    : "";

  const hasPrereqEdges = sequence.hasPrerequisites !== false;
  const categoryFilterOptions = [
    `<option value="all" ${categoryFilter === "all" ? "selected" : ""}>All Categories</option>`,
    ...Object.entries(CATEGORIES)
      .filter(([k]) => (sequence.stats?.byCategory?.[k] || 0) > 0)
      .map(([k, v]) => {
        const label =
          k === "thesis" && sequence.major === "EEE"
            ? "Thesis / Project"
            : v.label;
        return `<option value="${k}" ${categoryFilter === k ? "selected" : ""}>${escapeHtml(label)}</option>`;
      }),
  ].join("");

  const stateFilterOptions = [
    { id: "all", label: "All States" },
    { id: "ready", label: "Ready to Take" },
    { id: "completed", label: "Completed" },
    ...(hasPrereqEdges ? [{ id: "locked", label: "Locked (HP Unmet)" }] : []),
  ]
    .map(
      (opt) =>
        `<option value="${opt.id}" ${stateFilter === opt.id ? "selected" : ""}>${opt.label}</option>`,
    )
    .join("");

  let totalMatchedCards = 0;

  const semestersHtml = sequence.semesters
    .map((semEntry) => {
      const filteredCourses = semEntry.courses.filter((course) => {
        if (!matchesSearchQuery(course, searchQuery, configState)) return false;
        if (categoryFilter !== "all" && course.cat !== categoryFilter) return false;

        if (stateFilter !== "all") {
          const flags = getCourseStateFlags(
            course,
            sequence,
            configState,
            selectedCourseId,
          );
          if (stateFilter === "ready" && !flags.isReady) return false;
          if (stateFilter === "completed" && !flags.isCompleted) return false;
          if (stateFilter === "locked" && !flags.isLocked) return false;
        }
        return true;
      });

      if (filteredCourses.length === 0) return "";
      totalMatchedCards += filteredCourses.length;

      const trackableSem = semEntry.courses.filter((c) => !c.isOptionalDeferred);
      const doneSem = trackableSem.filter((c) =>
        isCourseDone(c.id, configState),
      ).length;
      const semPct =
        trackableSem.length > 0
          ? Math.round((doneSem / trackableSem.length) * 100)
          : 0;

      const cardsHtml = filteredCourses
        .map((c) => renderCourseCard(c, sequence, configState, selectedCourseId))
        .join("");

      return `
        <section id="sem-anchor-${escapeHtml(semEntry.sem)}" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <h2 class="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                Semester ${escapeHtml(semEntry.sem)}
              </h2>
              ${
                semEntry.isRS
                  ? `<span class="text-xs font-medium text-blue-700 dark:text-blue-400">· Residential Semester</span>`
                  : ""
              }
            </div>
            <div class="flex items-center gap-3">
              <div class="w-24 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-sm overflow-hidden hidden sm:block">
                <div class="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300" style="width: ${semPct}%"></div>
              </div>
              <span class="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                ${doneSem} / ${trackableSem.length} done
              </span>
            </div>
          </div>
          <div class="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            ${cardsHtml}
          </div>
        </section>
      `;
    })
    .join("");

  const selectedCourse = selectedCourseId
    ? sequence.courseMap[selectedCourseId]
    : null;

  return `
    <div class="space-y-5">
      <!-- Sequence Controls & Filters -->
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              ${escapeHtml(sequence.major)} Course Sequence
            </h1>
            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              ${escapeHtml(sequence.programTitle)}${
                usesPlacement
                  ? ` · Placement <span class="font-mono font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(sequence.label)}</span>`
                  : ` · ${escapeHtml(sequence.totalSemesters)} Semesters`
              }
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden">
              ${MAJOR_LIST.map((m) => {
                const active = m === appState.major;
                return `<button type="button" data-action="set-major" data-major="${m}"
                  class="px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-[#0f2447] text-white dark:bg-blue-600"
                      : "bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }">${m}</button>`;
              }).join("")}
            </div>

            ${
              usesPlacement
                ? `<label class="sr-only" for="seqPlacementSelect">Placement Combination</label>
                   <select id="seqPlacementSelect" data-action="select-placement-dropdown"
                     class="px-3 py-1.5 text-xs font-mono font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-600 cursor-pointer">
                     ${placementSelectOptions}
                   </select>`
                : ""
            }
          </div>
        </div>

        <!-- Search & Filter Row -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_190px_180px] gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div class="relative">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              ${icon("search", "w-4 h-4")}
            </span>
            <input type="search" id="courseSearchInput" data-action="search-courses"
              value="${escapeHtml(searchQuery)}"
              placeholder="Search code, custom slots, or prereq (${escapeHtml(sequence.programMeta?.searchPlaceholder || "e.g. CSE220")})..."
              aria-label="Search courses"
              class="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-blue-600 dark:focus:border-blue-400" />
          </div>

          <select data-action="filter-category" aria-label="Filter by category"
            class="px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-600 cursor-pointer">
            ${categoryFilterOptions}
          </select>

          <select data-action="filter-state" aria-label="Filter by course readiness state"
            class="px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-600 cursor-pointer">
            ${stateFilterOptions}
          </select>
        </div>

        <!-- Accessible State Key (Non-color icon + text + border) -->
        <div class="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
          <span class="font-semibold text-slate-800 dark:text-slate-100">Card States:</span>
          ${hasPrereqEdges ? `<span class="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">${icon("lock", "w-3.5 h-3.5")} Normal / Locked</span>` : ""}
          <span class="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-medium">${icon("unlock", "w-3.5 h-3.5")} Ready</span>
          <span class="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 font-semibold">${icon("focus", "w-3.5 h-3.5")} Selected</span>
          ${
            hasPrereqEdges
              ? `<span class="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-semibold">${icon("shieldAlert", "w-3.5 h-3.5")} Hard Prereq</span>
                 <span class="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-semibold">${icon("gitBranch", "w-3.5 h-3.5")} Soft Prereq</span>
                 <span class="inline-flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400 font-semibold">${icon("arrowDownRight", "w-3.5 h-3.5")} Unlocked</span>`
              : ""
          }
          <span class="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">${icon("checkCircle", "w-3.5 h-3.5")} Completed</span>
        </div>
        ${
          !hasPrereqEdges
            ? `<div data-v3-prereq-notice="true" class="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                 ${icon("info", "w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0")}
                 <span>The BSEEE V3 sheet does not list prerequisites, so none are enforced for EEE.</span>
               </div>`
            : ""
        }
      </section>

      <!-- Main Sequence + Desktop Sticky Inspector -->
      ${
        selectedCourse
          ? `<div class="xl:hidden bg-blue-50/90 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3">
               <div class="min-w-0">
                 <div class="text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Inspecting Course</div>
                 <div class="font-mono text-sm font-bold text-slate-900 dark:text-white truncate">${escapeHtml(getCourseDisplayCode(selectedCourse, configState.text))}</div>
               </div>
               <div class="flex items-center gap-2 shrink-0">
                 <button type="button" data-action="open-detail-modal"
                   class="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0f2447] text-white dark:bg-blue-600 whitespace-nowrap cursor-pointer">
                   View Details
                 </button>
                 <button type="button" data-action="clear-selection"
                   class="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer">
                   Clear
                 </button>
               </div>
             </div>`
          : ""
      }
      <div class="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
        <div class="space-y-4 min-w-0">
          ${
            totalMatchedCards > 0
              ? semestersHtml
              : `<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center space-y-3">
                   <div class="text-sm font-semibold text-slate-900 dark:text-white">No matching courses found</div>
                   <p class="text-xs text-slate-500 dark:text-slate-400">Adjust your search query or clear category and state filters.</p>
                   <button type="button" data-action="reset-filters"
                     class="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0f2447] text-white dark:bg-blue-600 cursor-pointer">
                     Clear Filters
                   </button>
                 </div>`
          }
        </div>

        <!-- Desktop Persistent Course Details Panel -->
        <aside aria-label="Course Details Inspector" class="hidden xl:block xl:sticky xl:top-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div class="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Course Details
            </h2>
          </div>
          ${renderCourseDetailsContent({
            course: selectedCourse,
            sequence,
            configState,
            isModal: false,
          })}
        </aside>
      </div>
    </div>
  `;
}
