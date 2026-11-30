import { icon } from "../icons.js";
import {
  formatCreditsLabel,
  getCategoryMeta,
  getCourseDisplayCode,
  matchesSearchQuery,
} from "../courseHelpers.js";
import {
  checkCoursePlanEligibility,
  computeOverallPlanStats,
  computeSemesterPlanStats,
  ensurePlanState,
} from "../plannerHelpers.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getCourseCreditBadge(course) {
  if (course.isMilestone) {
    return {
      text: "Milestone (Not a course)",
      cls: "text-[#475569] dark:text-slate-400 bg-[#F1F5F9] dark:bg-slate-800 border-[#E2E8F0] dark:border-slate-700",
    };
  }
  if (
    course.creditVerified === true &&
    typeof course.credits === "number" &&
    Number.isFinite(course.credits)
  ) {
    return {
      text: `${course.credits} cr (verified)`,
      cls: "text-[#00529B] dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border-[#0EA5E9]/40 dark:border-sky-800",
    };
  }
  return {
    text: "Credits unverified",
    cls: "text-[#475569] dark:text-slate-400 bg-[#F8FAFC] dark:bg-slate-800/70 border-[#E2E8F0] dark:border-slate-700",
  };
}

export function renderPlannerView({
  sequence,
  configState,
  plannerUi,
}) {
  const plan = ensurePlanState(configState);
  const semesters = plan.semesters;
  const safeTargetIdx = Math.max(
    0,
    Math.min(plannerUi.targetSemIndex || 0, semesters.length - 1),
  );
  const targetSem = semesters[safeTargetIdx];
  const overall = computeOverallPlanStats(plan, sequence);

  const overallCreditsLabel = (() => {
    if (overall.totalCourses === 0) return "0 planned courses";
    const parts = [`${overall.totalCourses} ${overall.totalCourses === 1 ? "course" : "courses"}`];
    if (overall.totalVerifiedCredits > 0) {
      parts.push(`${overall.totalVerifiedCredits} verified credits`);
    }
    if (overall.unverifiedLabel) {
      parts.push(overall.unverifiedLabel);
    }
    return parts.join(" · ");
  })();

  const targetOptionsHtml = semesters
    .map(
      (s, idx) =>
        `<option value="${idx}" ${idx === safeTargetIdx ? "selected" : ""}>${escapeHtml(s.label)} (${s.courseIds.length})</option>`,
    )
    .join("");

  const headerStripHtml = `
    <section aria-label="Semester Planner Summary" class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden flex flex-col xl:flex-row">
      <div class="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 xl:min-w-[380px] flex items-center justify-between gap-3 border-b xl:border-b-0 xl:border-r border-slate-800 dark:bg-slate-950">
        <div class="min-w-0">
          <div class="font-heading text-sm sm:text-[15px] font-semibold text-white truncate">
            Semester Planner · ${escapeHtml(sequence.major)} (${escapeHtml(sequence.label)})
          </div>
          <div class="font-mono text-xs text-slate-300 mt-0.5 truncate">
            <span class="text-[#38BDF8] font-semibold">${overall.semesterCount} ${overall.semesterCount === 1 ? "term" : "terms"}</span>
            <span class="text-slate-500 mx-1">·</span>
            <span>${escapeHtml(overallCreditsLabel)}</span>
          </div>
        </div>
        <span class="w-1.5 h-6 rounded-[1px] bg-[#0EA5E9] hidden sm:block shrink-0" aria-hidden="true"></span>
      </div>

      <div class="flex-1 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2.5">
          <label for="plannerTargetSelect" class="text-[13px] font-medium text-[#475569] dark:text-slate-400">
            Target Semester:
          </label>
          <select id="plannerTargetSelect" data-action="planner-select-target"
            class="min-h-[44px] px-3 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#0EA5E9] cursor-pointer max-w-full">
            ${targetOptionsHtml}
          </select>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button type="button" data-action="planner-add-semester"
            class="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-md bg-[#00529B] text-white hover:bg-[#003F7A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap">
            ${icon("plus", "w-4 h-4")}
            <span>Add Semester</span>
          </button>
          ${
            overall.totalCourses + overall.totalMilestones > 0
              ? `<button type="button" data-action="planner-clear-all"
                  class="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-md border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-transparent text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer whitespace-nowrap">
                  ${icon("rotateCcw", "w-3.5 h-3.5")}
                  <span>Clear Plan</span>
                 </button>`
              : ""
          }
        </div>
      </div>
    </section>
  `;

  // Planned Semesters Timeline
  const semesterCardsHtml = semesters
    .map((sem, semIdx) => {
      const isTarget = semIdx === safeTargetIdx;
      const stats = computeSemesterPlanStats(sem, sequence);

      const courseItemsHtml =
        sem.courseIds.length === 0
          ? `<div class="py-6 px-4 text-center rounded-md border border-dashed border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/70 dark:bg-slate-950/40 text-sm text-[#475569] dark:text-slate-400">
               No courses planned in ${escapeHtml(sem.label)} yet. ${isTarget ? "Use the course picker to add eligible courses." : `Click "Target Here" to add courses to this semester.`}
             </div>`
          : `<div class="space-y-2.5">
              ${sem.courseIds
                .map((cid) => {
                  const course = sequence.courseMap[cid];
                  if (!course) return "";
                  const cat = getCategoryMeta(course.cat);
                  const display = getCourseDisplayCode(course, configState.text);
                  const creditBadge = getCourseCreditBadge(course);

                  // Check SP advisories and move-earlier eligibility
                  const checkSelf = checkCoursePlanEligibility(
                    course,
                    semIdx,
                    plan,
                    sequence,
                    configState,
                    { ignoreCurrentPlacement: true },
                  );
                  const earlierCheck =
                    semIdx > 0
                      ? checkCoursePlanEligibility(
                          course,
                          semIdx - 1,
                          plan,
                          sequence,
                          configState,
                          { ignoreCurrentPlacement: true },
                        )
                      : null;

                  const hpLabelText =
                    course.hp && course.hp.length > 0
                      ? `HP met (${course.hpLabel || course.hp.join(" + ")})`
                      : "No HP required";

                  return `
                    <div class="rounded-md border border-[#E2E8F0] dark:border-slate-800 ${cat.topStripe} bg-white dark:bg-slate-950/60 p-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                      <div class="min-w-0 space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-heading text-[15px] font-semibold text-[#0F172A] dark:text-white">${escapeHtml(display)}</span>
                          <span class="text-xs font-medium ${cat.accentText}">${escapeHtml(cat.label)}</span>
                          <span class="text-[11px] font-mono px-1.5 py-0.5 rounded border ${creditBadge.cls}">
                            ${escapeHtml(creditBadge.text)}
                          </span>
                        </div>
                        <div class="text-xs text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                          ${icon("check", "w-3.5 h-3.5 shrink-0")}
                          <span>${escapeHtml(hpLabelText)}</span>
                        </div>
                        ${
                          checkSelf.spWarnings.length > 0
                            ? `<div class="text-xs text-amber-700 dark:text-amber-400 font-medium flex items-start gap-1">
                                ${icon("alertTriangle", "w-3.5 h-3.5 shrink-0 mt-0.5")}
                                <span>${escapeHtml(checkSelf.spWarnings.join(" "))}</span>
                               </div>`
                            : ""
                        }
                      </div>

                      <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                        ${
                          semIdx > 0
                            ? `<button type="button"
                                data-action="planner-move-course"
                                data-course-id="${escapeHtml(course.id)}"
                                data-target-sem="${semIdx - 1}"
                                ${earlierCheck?.eligible ? "" : "disabled"}
                                title="${escapeHtml(earlierCheck?.eligible ? `Move to ${semesters[semIdx - 1].label}` : earlierCheck?.reason || "Cannot move earlier")}"
                                aria-label="Move ${escapeHtml(display)} to earlier semester"
                                class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded border text-xs transition-colors ${
                                  earlierCheck?.eligible
                                    ? "border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300 hover:border-[#00529B] hover:text-[#00529B] cursor-pointer"
                                    : "border-[#E2E8F0]/60 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                                }">
                                ${icon("arrowLeft", "w-4 h-4")}
                               </button>`
                            : ""
                        }
                        ${
                          semIdx < semesters.length - 1
                            ? `<button type="button"
                                data-action="planner-move-course"
                                data-course-id="${escapeHtml(course.id)}"
                                data-target-sem="${semIdx + 1}"
                                title="Move to ${escapeHtml(semesters[semIdx + 1].label)}"
                                aria-label="Move ${escapeHtml(display)} to later semester"
                                class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded border border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-300 hover:border-[#00529B] hover:text-[#00529B] transition-colors cursor-pointer">
                                ${icon("arrowRight", "w-4 h-4")}
                               </button>`
                            : ""
                        }
                        <button type="button"
                          data-action="planner-remove-course"
                          data-course-id="${escapeHtml(course.id)}"
                          title="Remove from plan (cascades dependent planned courses)"
                          aria-label="Remove ${escapeHtml(display)} from plan"
                          class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer">
                          ${icon("close", "w-4 h-4")}
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join("")}
             </div>`;

      return `
        <article class="bg-white dark:bg-slate-900 rounded-lg border ${
          isTarget
            ? "border-2 border-[#00529B] dark:border-blue-400 ring-1 ring-[#0EA5E9]/25 dark:ring-0"
            : "border-[#E2E8F0] dark:border-slate-800"
        } overflow-hidden">
          <div class="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 ${
            isTarget
              ? "bg-sky-50/55 dark:bg-blue-950/30"
              : "bg-[#F8FAFC] dark:bg-slate-800/40"
          } flex flex-wrap items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
              <span class="font-mono text-xs font-semibold px-2 py-0.5 rounded ${
                isTarget
                  ? "bg-[#002147] text-white dark:bg-blue-600"
                  : "bg-white text-[#0F172A] border border-[#E2E8F0] dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700"
              } tabular-nums shrink-0">
                0${semIdx + 1}
              </span>
              <input type="text"
                data-action="planner-rename-semester"
                data-sem-index="${semIdx}"
                value="${escapeHtml(sem.label)}"
                aria-label="Semester ${semIdx + 1} label"
                class="min-w-0 flex-1 max-w-[190px] sm:max-w-[220px] min-h-[44px] px-2 py-1 text-sm sm:text-[15px] font-heading font-semibold rounded border border-transparent hover:border-[#E2E8F0] focus:border-[#0EA5E9] focus:bg-white dark:focus:bg-slate-950 bg-transparent text-[#0F172A] dark:text-white focus:outline-none" />
            </div>

            <div class="flex flex-wrap items-center gap-2 shrink-0">
              ${
                isTarget
                  ? `<span class="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold bg-[#00529B] text-white dark:bg-blue-600">
                      ${icon("focus", "w-3.5 h-3.5")}
                      <span>Active Target</span>
                     </span>`
                  : `<button type="button" data-action="planner-set-target" data-sem-index="${semIdx}"
                      class="min-h-[44px] px-3 py-2 rounded text-xs font-medium border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#00529B] dark:text-blue-400 hover:border-[#00529B] cursor-pointer transition-colors">
                      Target Here
                     </button>`
              }
              ${
                semesters.length > 1
                  ? `<button type="button" data-action="planner-remove-semester" data-sem-index="${semIdx}"
                      title="Remove this semester slot"
                      aria-label="Remove ${escapeHtml(sem.label)}"
                      class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded border border-[#E2E8F0] dark:border-slate-700 text-[#475569] hover:text-rose-700 hover:border-rose-300 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer transition-colors">
                      ${icon("close", "w-4 h-4")}
                     </button>`
                  : ""
              }
            </div>
          </div>

          <!-- Per-Semester Count & Verified-Only Credits Bar -->
          <div class="px-4 py-2 border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px]">
            <div class="font-mono font-semibold text-[#0F172A] dark:text-slate-200 tabular-nums">
              ${stats.courseCount} ${stats.courseCount === 1 ? "course" : "courses"}${
                stats.milestoneCount > 0
                  ? ` <span class="text-[#475569] dark:text-slate-400 font-normal">+ ${stats.milestoneCount} ${stats.milestoneCount === 1 ? "milestone" : "milestones"}</span>`
                  : ""
              }
            </div>
            <div class="font-mono tabular-nums ${
              stats.unverifiedCount > 0
                ? "text-amber-700 dark:text-amber-400 font-medium"
                : "text-[#00529B] dark:text-blue-400 font-semibold"
            }">
              ${escapeHtml(stats.creditSummaryText)}
            </div>
          </div>

          <div class="p-3.5">
            ${courseItemsHtml}
          </div>
        </article>
      `;
    })
    .join("");

  // Course Picker from current sequence
  const allSequenceCourses = sequence.semesters
    .flatMap((s) => s.courses)
    .filter((c) => !c.isOptionalDeferred);

  const pickerFilter = plannerUi.filter || "all_remaining";
  const searchQuery = plannerUi.searchQuery || "";

  const evaluatedCourses = allSequenceCourses
    .map((course) => {
      const check = checkCoursePlanEligibility(
        course,
        safeTargetIdx,
        plan,
        sequence,
        configState,
      );
      return { course, check };
    })
    .filter(({ course, check }) => {
      if (!matchesSearchQuery(course, searchQuery, configState)) return false;
      if (pickerFilter === "eligible") return check.eligible;
      if (pickerFilter === "blocked") return check.status === "blocked";
      if (pickerFilter === "all_remaining") return check.status !== "completed";
      return true;
    });

  const pickerCardsHtml =
    evaluatedCourses.length === 0
      ? `<div class="p-6 text-center text-sm text-[#475569] dark:text-slate-400">
           No courses match the current filter or search query.
         </div>`
      : `<div class="divide-y divide-[#E2E8F0] dark:divide-slate-800 max-h-[680px] overflow-y-auto">
          ${evaluatedCourses
            .map(({ course, check }) => {
              const cat = getCategoryMeta(course.cat);
              const display = getCourseDisplayCode(course, configState.text);
              const creditBadge = getCourseCreditBadge(course);

              let rightControlHtml = "";
              if (check.eligible) {
                rightControlHtml = `
                  <button type="button"
                    data-action="planner-add-course"
                    data-course-id="${escapeHtml(course.id)}"
                    class="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#00529B] hover:bg-[#003F7A] dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors shrink-0 cursor-pointer">
                    ${icon("plus", "w-3.5 h-3.5")}
                    <span>Add</span>
                  </button>`;
              } else if (check.status === "completed") {
                rightControlHtml = `
                  <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-[#10B981]/40 shrink-0">
                    ${icon("checkCircle", "w-3.5 h-3.5")}
                    <span>${escapeHtml(check.reason)}</span>
                  </span>`;
              } else if (
                check.status === "in_target" ||
                check.status === "planned_elsewhere"
              ) {
                rightControlHtml = `
                  <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-sky-50 dark:bg-blue-950/40 text-[#00529B] dark:text-blue-300 border border-[#0EA5E9]/40 shrink-0">
                    ${icon("calendar", "w-3.5 h-3.5")}
                    <span>${escapeHtml(check.plannedSemLabel || targetSem.label)}</span>
                  </span>`;
              } else {
                rightControlHtml = `
                  <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-[#F1F5F9] dark:bg-slate-800 text-[#475569] dark:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 shrink-0">
                    ${icon("lock", "w-3.5 h-3.5")}
                    <span>Blocked</span>
                  </span>`;
              }

              return `
                <div class="p-3.5 space-y-2 ${
                  check.eligible
                    ? "bg-white dark:bg-slate-900"
                    : "bg-[#F8FAFC]/70 dark:bg-slate-900/60"
                }">
                  <div class="flex items-start justify-between gap-2.5">
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="font-heading text-[15px] font-semibold text-[#0F172A] dark:text-white">${escapeHtml(display)}</span>
                        <span class="font-mono text-xs text-[#475569] dark:text-slate-400">· Sem ${escapeHtml(course.semester)}</span>
                      </div>
                      <div class="flex flex-wrap items-center gap-2 mt-0.5">
                        <span class="text-xs font-medium ${cat.accentText}">${escapeHtml(cat.label)}</span>
                        <span class="text-[11px] font-mono px-1.5 py-0.5 rounded border ${creditBadge.cls}" title="${escapeHtml(formatCreditsLabel(course))}">
                          ${escapeHtml(creditBadge.text)}
                        </span>
                      </div>
                    </div>
                    ${rightControlHtml}
                  </div>

                  ${
                    check.status === "blocked"
                      ? `<div class="text-xs text-rose-700 dark:text-rose-400 font-medium flex items-start gap-1.5 leading-snug">
                          ${icon("shieldAlert", "w-3.5 h-3.5 shrink-0 mt-0.5")}
                          <span>${escapeHtml(check.reason)}</span>
                         </div>`
                      : ""
                  }

                  ${
                    check.eligible && check.spWarnings.length > 0
                      ? `<div class="text-xs text-amber-700 dark:text-amber-400 font-medium flex items-start gap-1.5 leading-snug">
                          ${icon("alertTriangle", "w-3.5 h-3.5 shrink-0 mt-0.5")}
                          <span>${escapeHtml(check.spWarnings.join(" "))} (non-blocking)</span>
                         </div>`
                      : ""
                  }
                </div>
              `;
            })
            .join("")}
         </div>`;

  const filterOptionsHtml = [
    { id: "all_remaining", label: "All Remaining" },
    { id: "eligible", label: "Eligible for Target" },
    { id: "blocked", label: "Blocked by HP" },
    { id: "all", label: "All Sequence Courses" },
  ]
    .map(
      (opt) =>
        `<option value="${opt.id}" ${pickerFilter === opt.id ? "selected" : ""}>${opt.label}</option>`,
    )
    .join("");

  return `
    <div class="space-y-5">
      <div>
        <h1 class="font-heading text-[26px] sm:text-[32px] font-bold tracking-[-0.02em] leading-tight text-[#0F172A] dark:text-white">
          Semester Planner
        </h1>
        <p class="text-[15px] sm:text-base text-[#334155] dark:text-slate-400 mt-1 leading-relaxed">
          Organize upcoming semesters while enforcing hard prerequisites across terms. Credit totals reflect verified numeric credits only.
        </p>
      </div>

      ${headerStripHtml}

      <div class="grid grid-cols-1 xl:grid-cols-[1fr_430px] gap-5 items-start">
        <section aria-label="Planned Semesters" class="space-y-4 min-w-0">
          ${semesterCardsHtml}
        </section>

        <aside aria-label="Course Picker" class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden xl:sticky xl:top-20">
          <div class="px-4 py-3 border-b border-[#001633] bg-[#002147] text-white dark:border-slate-800 dark:bg-slate-800/40 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="font-mono text-[11px] text-[#38BDF8] uppercase tracking-wide">Adding to Target</div>
              <h2 id="plannerPickerTargetTitle" class="font-heading text-sm sm:text-[15px] font-semibold text-white truncate">
                ${escapeHtml(targetSem.label)}
              </h2>
            </div>
            <span class="w-2 h-2 rounded-[1px] bg-[#0EA5E9] dark:bg-blue-400 shrink-0" aria-hidden="true"></span>
          </div>

          <div class="p-3.5 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/35 space-y-2.5">
            <div class="relative">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569] dark:text-slate-400 pointer-events-none">
                ${icon("search", "w-4 h-4")}
              </span>
              <input type="search" id="plannerSearchInput" data-action="planner-search"
                value="${escapeHtml(searchQuery)}"
                placeholder="Search course code or prereq..."
                aria-label="Search courses to plan"
                class="min-h-[44px] w-full pl-9 pr-3 py-2 text-sm rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:border-[#0EA5E9]" />
            </div>
            <select data-action="planner-filter" aria-label="Filter sequence courses"
              class="min-h-[44px] w-full px-3 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#0EA5E9] cursor-pointer">
              ${filterOptionsHtml}
            </select>
          </div>

          ${pickerCardsHtml}
        </aside>
      </div>
    </div>
  `;
}
