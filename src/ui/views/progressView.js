import { icon } from "../icons.js";
import { computeProgressAnalytics } from "../analyticsHelpers.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderOverallProgressRingSvg(pct) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 34;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (safePct / 100) * circumference;

  return `
    <svg viewBox="0 0 88 88" class="w-20 h-20 shrink-0" role="img" aria-label="Overall curriculum completion ${safePct}%">
      <circle
        cx="44" cy="44" r="${r}"
        fill="none"
        stroke-width="8"
        class="stroke-[#E2E8F0] dark:stroke-slate-800"
      />
      <circle
        cx="44" cy="44" r="${r}"
        fill="none"
        stroke-width="8"
        stroke-linecap="butt"
        stroke-dasharray="${circumference.toFixed(2)}"
        stroke-dashoffset="${offset.toFixed(2)}"
        transform="rotate(-90 44 44)"
        class="${safePct === 100 ? "stroke-[#10B981] dark:stroke-emerald-400" : "stroke-[#00529B] dark:stroke-blue-500"} transition-all duration-300"
      />
      <text
        x="44" y="47"
        text-anchor="middle"
        font-size="16"
        font-weight="700"
        class="font-mono fill-[#0F172A] dark:fill-white tabular-nums"
      >${safePct}%</text>
    </svg>
  `;
}

function renderCategoryBarChartSvg(categories) {
  if (!categories.length) {
    return `<p class="text-sm text-[#64748B] dark:text-slate-400">No curriculum categories found.</p>`;
  }

  const rowHeight = 46;
  const topPad = 8;
  const chartHeight = topPad + categories.length * rowHeight;
  const barX = 164;
  const barWidth = 310;

  const rowsSvg = categories
    .map((cat, idx) => {
      const y = topPad + idx * rowHeight;
      const fillW = Math.round((cat.pct / 100) * barWidth);

      return `
        <g>
          <title>${escapeHtml(cat.label)}: ${cat.done}/${cat.total} (${cat.pct}%) · ${escapeHtml(cat.creditStats.summaryText)}</title>
          <rect x="0" y="${y + 7}" width="10" height="10" rx="2" fill="${cat.svgColorLight}" class="dark:hidden" />
          <rect x="0" y="${y + 7}" width="10" height="10" rx="2" fill="${cat.svgColorDark}" class="hidden dark:inline" />
          <text x="18" y="${y + 16}" font-size="13" font-weight="600" class="fill-[#0F172A] dark:fill-slate-100">
            ${escapeHtml(cat.label)}
          </text>
          <text x="18" y="${y + 32}" font-size="11" class="font-mono fill-[#475569] dark:fill-slate-400">
            ${escapeHtml(cat.doneCreditStats.verifiedCredits > 0 ? `${cat.doneCreditStats.verifiedCredits} verified cr done` : `${cat.done} of ${cat.total} complete`)}
          </text>

          <rect x="${barX}" y="${y + 8}" width="${barWidth}" height="12" rx="2" class="fill-[#F1F5F9] dark:fill-slate-800" />
          ${
            fillW > 0
              ? `<rect x="${barX}" y="${y + 8}" width="${fillW}" height="12" rx="2" fill="${cat.svgColorLight}" class="dark:hidden" />
                 <rect x="${barX}" y="${y + 8}" width="${fillW}" height="12" rx="2" fill="${cat.svgColorDark}" class="hidden dark:inline" />`
              : ""
          }

          <text x="556" y="${y + 18}" text-anchor="end" font-size="13" font-weight="700" class="font-mono fill-[#0F172A] dark:fill-slate-100 tabular-nums">
            ${cat.pct}%
          </text>
          <text x="556" y="${y + 33}" text-anchor="end" font-size="11" class="font-mono fill-[#475569] dark:fill-slate-400 tabular-nums">
            ${cat.done}/${cat.total}
          </text>
        </g>
      `;
    })
    .join("");

  return `
    <svg viewBox="0 0 560 ${chartHeight}" class="w-full h-auto overflow-visible" role="img" aria-label="Completion percentage by curriculum category">
      ${rowsSvg}
    </svg>
  `;
}

function renderSemesterColumnChartSvg(semesters) {
  if (!semesters.length) {
    return `<p class="text-sm text-[#64748B] dark:text-slate-400">No semester data found.</p>`;
  }

  const width = 700;
  const height = 224;
  const padLeft = 40;
  const padRight = 14;
  const padTop = 24;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const slotW = plotW / semesters.length;
  const barW = Math.min(34, Math.max(16, Math.floor(slotW * 0.62)));

  const gridLines = [0, 25, 50, 75, 100]
    .map((tick) => {
      const y = padTop + plotH - (tick / 100) * plotH;
      return `
        <g>
          <line
            x1="${padLeft}" y1="${y.toFixed(1)}"
            x2="${width - padRight}" y2="${y.toFixed(1)}"
            stroke-dasharray="${tick === 0 ? "none" : "3 3"}"
            class="${tick === 0 ? "stroke-[#CBD5E1] dark:stroke-slate-700" : "stroke-[#E2E8F0] dark:stroke-slate-800"}"
          />
          <text x="${padLeft - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" class="font-mono fill-[#475569] dark:fill-slate-400 tabular-nums">
            ${tick}%
          </text>
        </g>
      `;
    })
    .join("");

  const barsSvg = semesters
    .map((sem, idx) => {
      const cx = padLeft + idx * slotW + slotW / 2;
      const x = cx - barW / 2;
      const barH = Math.round((sem.pct / 100) * plotH);
      const y = padTop + plotH - barH;
      const isComplete = sem.total > 0 && sem.done === sem.total;
      const hasProgress = sem.done > 0;
      const barColorCls = isComplete
        ? "fill-[#10B981] dark:fill-emerald-500"
        : hasProgress
          ? "fill-[#00529B] dark:fill-blue-500"
          : "fill-transparent";

      return `
        <g>
          <title>Sem ${escapeHtml(sem.sem)}${sem.isRS ? " (Residential)" : ""}: ${sem.done}/${sem.total} (${sem.pct}%) · ${escapeHtml(sem.creditStats.summaryText)}</title>
          <rect
            x="${x.toFixed(1)}" y="${padTop}"
            width="${barW}" height="${plotH}" rx="2"
            class="fill-[#F1F5F9] dark:fill-slate-800/70"
          />
          ${
            barH > 0
              ? `<rect
                  x="${x.toFixed(1)}" y="${y.toFixed(1)}"
                  width="${barW}" height="${barH}" rx="2"
                  class="${barColorCls}"
                />`
              : ""
          }
          <text
            x="${cx.toFixed(1)}" y="${Math.max(12, y - 6).toFixed(1)}"
            text-anchor="middle" font-size="11" font-weight="600"
            class="font-mono ${isComplete ? "fill-emerald-700 dark:fill-emerald-400" : "fill-[#334155] dark:fill-slate-300"} tabular-nums"
          >
            ${sem.pct}%
          </text>
          <text
            x="${cx.toFixed(1)}" y="${padTop + plotH + 17}"
            text-anchor="middle" font-size="11" font-weight="600"
            class="font-mono fill-[#0F172A] dark:fill-slate-200 tabular-nums"
          >
            S${escapeHtml(sem.sem)}
          </text>
          ${
            sem.isRS
              ? `<text x="${cx.toFixed(1)}" y="${padTop + plotH + 31}" text-anchor="middle" font-size="10" class="font-mono fill-[#00529B] dark:fill-sky-400">RS</text>`
              : `<text x="${cx.toFixed(1)}" y="${padTop + plotH + 31}" text-anchor="middle" font-size="10" class="font-mono fill-[#475569] dark:fill-slate-400 tabular-nums">${sem.done}/${sem.total}</text>`
          }
        </g>
      `;
    })
    .join("");

  return `
    <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto" role="img" aria-label="Completion percentage by semester">
      ${gridLines}
      ${barsSvg}
    </svg>
  `;
}

export function renderProgressView({
  sequence,
  configState,
  progressUi = { nextFilter: "all", chainFilter: "all" },
}) {
  const analytics = computeProgressAnalytics(sequence, configState);
  const {
    overall,
    categories,
    semesters,
    whatCanTakeNext,
    readyMilestones,
    prereqChains,
    softAdvisories,
  } = analytics;

  const summaryCardsHtml = `
    <section aria-label="Overall Progress Summary" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-[#0F172A] text-white border border-[#0F172A] dark:bg-slate-900 dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between">
        <div>
          <div class="text-[13px] font-medium text-slate-300 dark:text-slate-400">Total Curriculum</div>
          <div class="mt-2 font-heading text-2xl sm:text-[26px] font-bold tabular-nums text-white leading-tight">
            ${overall.totalTrackable} Courses
          </div>
          <div class="mt-1 text-[13px] font-mono tabular-nums ${
            overall.overallCredits.verifiedCredits > 0 && overall.overallCredits.unverifiedCourseCount === 0
              ? "text-[#38BDF8] font-semibold"
              : "text-amber-300 dark:text-amber-400"
          }">
            ${escapeHtml(overall.overallCredits.summaryText)}
          </div>
        </div>
        <div class="mt-3 pt-2.5 border-t border-white/10 dark:border-slate-800 font-mono text-[13px] text-slate-300 dark:text-slate-400">
          ${escapeHtml(sequence.major)} · ${escapeHtml(sequence.label)}
        </div>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between">
        <div>
          <div class="text-[13px] font-medium text-[#475569] dark:text-slate-400">Completed</div>
          <div class="mt-2 font-heading text-2xl sm:text-[26px] font-bold tabular-nums text-emerald-700 dark:text-emerald-400 leading-tight">
            ${overall.completedCount} Courses
          </div>
          <div class="mt-1 text-[13px] font-mono tabular-nums text-[#334155] dark:text-slate-300">
            ${escapeHtml(overall.completedCount === 0 ? "0 verified credits" : overall.completedCredits.summaryText)}
          </div>
        </div>
        <div class="mt-3 pt-2.5 border-t border-[#E2E8F0] dark:border-slate-800 text-[13px] text-[#475569] dark:text-slate-400">
          Marked done or waived
        </div>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between">
        <div>
          <div class="text-[13px] font-medium text-[#475569] dark:text-slate-400">Remaining</div>
          <div class="mt-2 font-heading text-2xl sm:text-[26px] font-bold tabular-nums text-[#0F172A] dark:text-white leading-tight">
            ${overall.remainingCount} Courses
          </div>
          <div class="mt-1 text-[13px] font-mono tabular-nums text-[#334155] dark:text-slate-300">
            ${escapeHtml(overall.remainingCount === 0 ? "0 remaining" : overall.remainingCredits.summaryText)}
          </div>
        </div>
        <div class="mt-3 pt-2.5 border-t border-[#E2E8F0] dark:border-slate-800 text-[13px] text-[#475569] dark:text-slate-400 tabular-nums">
          ${whatCanTakeNext.length} ready now · ${prereqChains.totalBlockedCount} blocked by HP
        </div>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-[13px] font-medium text-[#475569] dark:text-slate-400">Overall Progress</div>
          <div class="mt-2 font-heading text-2xl sm:text-[26px] font-bold tabular-nums text-[#00529B] dark:text-blue-400 leading-tight">
            ${overall.completedCount} / ${overall.totalTrackable}
          </div>
          <div class="mt-1.5 text-[13px] text-[#475569] dark:text-slate-400">
            Courses completed
          </div>
        </div>
        ${renderOverallProgressRingSvg(overall.pct)}
      </div>
    </section>
  `;

  // Category breakdown + Plain SVG bar chart
  const categoryCreditNotesHtml = categories
    .map(
      (cat) => `
      <div class="flex items-center justify-between gap-3 py-2 border-b border-[#E2E8F0] dark:border-slate-800 last:border-b-0 text-xs sm:text-[13px]">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-2.5 h-2.5 rounded-xs ${cat.swatchBg} shrink-0"></span>
          <span class="font-medium text-[#0F172A] dark:text-slate-100 truncate">${escapeHtml(cat.label)}</span>
        </div>
        <div class="font-mono tabular-nums text-[#64748B] dark:text-slate-400 text-right shrink-0">
          ${escapeHtml(cat.creditStats.summaryText)}
        </div>
      </div>
    `,
    )
    .join("");

  const chartsRowHtml = `
    <section aria-label="Completion Charts" class="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div class="xl:col-span-5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-4">
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <h2 class="font-heading text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
              Completion by Category
            </h2>
            <span class="font-mono text-xs tabular-nums text-[#64748B] dark:text-slate-400">${categories.length} groups</span>
          </div>
          ${renderCategoryBarChartSvg(categories)}
        </div>
        <div class="pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <div class="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-1.5">Verified Credits by Category</div>
          ${categoryCreditNotesHtml}
        </div>
      </div>

      <div class="xl:col-span-7 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 class="font-heading text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
              Completion by Semester
            </h2>
            <div class="flex items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-xs bg-[#00529B] dark:bg-blue-500"></span>
                <span>In progress</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-xs bg-[#10B981] dark:bg-emerald-500"></span>
                <span>100% done</span>
              </span>
            </div>
          </div>
          ${renderSemesterColumnChartSvg(semesters)}
        </div>
        <div class="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] text-[#64748B] dark:text-slate-400">
          <span>Each bar shows completed vs. total trackable courses in that semester.</span>
          <span class="font-mono tabular-nums text-[#0F172A] dark:text-slate-200">${semesters.filter((s) => s.total > 0 && s.done === s.total).length} / ${semesters.length} semesters complete</span>
        </div>
      </div>
    </section>
  `;

  // "What Can I Take Next" Section (All courses whose HPs are done)
  const activeNextFilter = progressUi?.nextFilter || "all";
  const nextCategoryCounts = new Map();
  whatCanTakeNext.forEach((item) => {
    nextCategoryCounts.set(
      item.categoryId,
      (nextCategoryCounts.get(item.categoryId) || 0) + 1,
    );
  });

  const validNextFilter =
    activeNextFilter === "all" || nextCategoryCounts.has(activeNextFilter)
      ? activeNextFilter
      : "all";

  const filteredNextCourses =
    validNextFilter === "all"
      ? whatCanTakeNext
      : whatCanTakeNext.filter((item) => item.categoryId === validNextFilter);

  const nextFilterButtonsHtml = [
    { id: "all", label: `All Ready (${whatCanTakeNext.length})` },
    ...categories
      .filter((cat) => nextCategoryCounts.has(cat.id))
      .map((cat) => ({
        id: cat.id,
        label: `${cat.label} (${nextCategoryCounts.get(cat.id)})`,
      })),
  ]
    .map((btn) => {
      const active = validNextFilter === btn.id;
      return `
        <button type="button" data-action="progress-next-filter" data-filter="${escapeHtml(btn.id)}"
          class="min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            active
              ? "bg-[#00529B] text-white dark:bg-blue-600"
              : "bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#00529B]"
          }">
          ${escapeHtml(btn.label)}
        </button>
      `;
    })
    .join("");

  const whatCanTakeNextListHtml =
    whatCanTakeNext.length === 0
      ? `<div class="p-6 text-center text-sm text-[#64748B] dark:text-slate-400">
           ${
             overall.remainingCount === 0
               ? "All curriculum courses are completed or waived."
               : "No remaining courses currently have all hard prerequisites satisfied."
           }
         </div>`
      : filteredNextCourses.length === 0
        ? `<div class="p-6 text-center text-sm text-[#64748B] dark:text-slate-400">
             No eligible courses in this category.
           </div>`
        : `<div class="divide-y divide-[#E2E8F0] dark:divide-slate-800 max-h-[520px] overflow-y-auto">
            ${filteredNextCourses
              .map((item) => {
                const { course, displayCode, categoryLabel, accentText, creditBadge, missingSpDisplays, directUnlockCount, transitiveUnlockCount } = item;
                const metaParts = [
                  `Sem ${course.semester}`,
                  categoryLabel,
                  creditBadge.text,
                ];
                if (directUnlockCount > 0) {
                  metaParts.push(
                    `Unlocks ${directUnlockCount} direct (${transitiveUnlockCount} total)`,
                  );
                }

                return `
                  <div class="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors">
                    <div class="min-w-0 space-y-1">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="font-heading text-[15px] sm:text-base font-semibold text-[#0F172A] dark:text-white">${escapeHtml(displayCode)}</span>
                        <span class="text-xs font-medium ${accentText}">${escapeHtml(categoryLabel)}</span>
                      </div>
                      <div class="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                        <span>Sem ${escapeHtml(course.semester)}</span>
                        <span aria-hidden="true">·</span>
                        <span class="${creditBadge.verified ? "text-[#00529B] dark:text-sky-400 font-medium" : ""}">${escapeHtml(creditBadge.text)}</span>
                        ${
                          directUnlockCount > 0
                            ? `<span aria-hidden="true">·</span>
                               <span class="text-emerald-700 dark:text-emerald-400 font-medium">Unlocks ${directUnlockCount} direct / ${transitiveUnlockCount} downstream</span>`
                            : ""
                        }
                      </div>
                      ${
                        missingSpDisplays.length > 0
                          ? `<div class="text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                              ${icon("alertTriangle", "w-3.5 h-3.5 shrink-0")}
                              <span>Soft prereq advisory (non-blocking): ${escapeHtml(missingSpDisplays.join(", "))}</span>
                             </div>`
                          : ""
                      }
                    </div>

                    <div class="flex items-center gap-2 shrink-0">
                      <button type="button" data-action="toggle-course-btn" data-course-id="${escapeHtml(course.id)}" data-next-done="true"
                        class="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                        ${icon("check", "w-3.5 h-3.5")}
                        <span>Mark Done</span>
                      </button>
                      <button type="button" data-action="inspect-from-dashboard" data-course-id="${escapeHtml(course.id)}"
                        class="min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#00529B] dark:text-blue-400 hover:border-[#00529B] transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                        Inspect
                      </button>
                    </div>
                  </div>
                `;
              })
              .join("")}
           </div>`;

  const readyMilestoneNoteHtml =
    readyMilestones.length > 0
      ? `<div class="px-4 sm:px-5 py-2.5 border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 text-xs text-[#334155] dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
           <span>Eligible non-course milestones ready now: <strong class="font-mono">${escapeHtml(readyMilestones.map((m) => m.displayCode).join(", "))}</strong></span>
           <span class="text-[#64748B] dark:text-slate-400">Milestones carry no course credits</span>
         </div>`
      : "";

  // Remaining Hard-Prerequisite Chains ("Courses Blocked by X")
  const activeChainFilter = progressUi?.chainFilter || "all";
  const filteredChains = prereqChains.chains.filter((ch) => {
    if (activeChainFilter === "ready_roots") return ch.isReadyRoot;
    if (activeChainFilter === "deep") return ch.maxChainDepth >= 2;
    return true;
  });

  const chainFilterButtonsHtml = [
    { id: "all", label: `All Blockers (${prereqChains.totalBlockerCount})` },
    { id: "ready_roots", label: `Ready Now (${prereqChains.readyRootBlockerCount})` },
    { id: "deep", label: `Deep Chains 2+ (${prereqChains.deepChainCount})` },
  ]
    .map((btn) => {
      const active = activeChainFilter === btn.id;
      return `
        <button type="button" data-action="progress-chain-filter" data-filter="${btn.id}"
          class="min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            active
              ? "bg-[#00529B] text-white dark:bg-blue-600"
              : "bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#00529B]"
          }">
          ${escapeHtml(btn.label)}
        </button>
      `;
    })
    .join("");

  const blockerChainsListHtml =
    prereqChains.chains.length === 0
      ? `<div class="p-6 text-center text-sm text-[#64748B] dark:text-slate-400">
           No remaining hard-prerequisite blockers. Every incomplete course in your sequence is directly eligible.
         </div>`
      : filteredChains.length === 0
        ? `<div class="p-6 text-center text-sm text-[#64748B] dark:text-slate-400">
             No prerequisite chains match this filter.
           </div>`
        : `<div class="divide-y divide-[#E2E8F0] dark:divide-slate-800 max-h-[580px] overflow-y-auto">
            ${filteredChains
              .map((ch) => {
                const directLinksHtml = ch.directBlockedCourses
                  .map(
                    (c) => `
                      <button type="button" data-action="inspect-from-dashboard" data-course-id="${escapeHtml(c.id)}"
                        class="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 text-xs font-mono font-medium rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/60 text-[#0F172A] dark:text-slate-200 hover:border-[#00529B] hover:text-[#00529B] dark:hover:text-blue-400 cursor-pointer">
                        ${escapeHtml(c.code)}
                      </button>`,
                  )
                  .join("");

                const pathsHtml = ch.samplePaths
                  .map((pathIds) => {
                    const stepsHtml = pathIds
                      .map((id, stepIdx) => {
                        const node = sequence.courseMap[id] || { id, code: id };
                        const label = node.code;
                        const isRoot = stepIdx === 0;
                        return `${stepIdx > 0 ? `<span class="text-[#475569] dark:text-slate-400 mx-0.5" aria-hidden="true">→</span>` : ""}<button type="button" data-action="inspect-from-dashboard" data-course-id="${escapeHtml(id)}" class="min-h-[44px] inline-flex items-center px-1.5 font-mono text-xs hover:underline cursor-pointer ${isRoot ? "font-bold text-[#00529B] dark:text-blue-400" : "text-[#334155] dark:text-slate-300"}">${escapeHtml(label)}</button>`;
                      })
                      .join("");
                    return `<div class="flex flex-wrap items-center px-2.5 rounded bg-[#F8FAFC] dark:bg-slate-800/40 border border-[#E2E8F0] dark:border-slate-800">${stepsHtml}</div>`;
                  })
                  .join("");

                return `
                  <div class="p-4 sm:p-5 space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-2.5">
                      <div class="min-w-0 space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <button type="button" data-action="inspect-from-dashboard" data-course-id="${escapeHtml(ch.blockerId)}"
                            class="min-h-[44px] inline-flex items-center font-heading text-[15px] sm:text-base font-bold text-[#0F172A] dark:text-white hover:text-[#00529B] dark:hover:text-blue-400 cursor-pointer text-left">
                            Blocked by ${escapeHtml(ch.blockerDisplay)}
                          </button>
                          <span class="text-xs font-mono text-[#475569] dark:text-slate-400">Sem ${escapeHtml(ch.blocker.semester)}</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-2 text-xs">
                          ${
                            ch.isReadyRoot
                              ? `<span class="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                                  ${icon("unlock", "w-3.5 h-3.5")}
                                  <span>Ready now (root blocker)</span>
                                 </span>`
                              : `<span class="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400">
                                  ${icon("lock", "w-3.5 h-3.5")}
                                  <span>Needs ${escapeHtml(ch.blockerMissingHpDisplays.join(", "))} first</span>
                                 </span>`
                          }
                          <span class="text-[#475569] dark:text-slate-400" aria-hidden="true">·</span>
                          <span class="font-mono tabular-nums text-[#334155] dark:text-slate-300">
                            ${ch.directBlockedCount} direct · ${ch.transitiveBlockedCount} downstream · Depth ${ch.maxChainDepth}
                          </span>
                        </div>
                      </div>

                      <button type="button" data-action="inspect-from-dashboard" data-course-id="${escapeHtml(ch.blockerId)}"
                        class="min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[#00529B] dark:text-blue-400 hover:border-[#00529B] whitespace-nowrap shrink-0 cursor-pointer">
                        Inspect
                      </button>
                    </div>

                    <div class="space-y-1.5">
                      <div class="text-xs font-medium text-[#64748B] dark:text-slate-400">
                        Courses directly blocked by ${escapeHtml(ch.blockerDisplay)}:
                      </div>
                      <div class="flex flex-wrap gap-1.5">
                        ${directLinksHtml}
                      </div>
                    </div>

                    ${
                      ch.maxChainDepth >= 2
                        ? `<div class="space-y-1.5">
                             <div class="text-xs font-medium text-[#64748B] dark:text-slate-400">
                               Remaining prerequisite chain paths:
                             </div>
                             <div class="space-y-1">
                               ${pathsHtml}
                             </div>
                           </div>`
                        : ""
                    }
                  </div>
                `;
              })
              .join("")}
           </div>`;

  // Semester Completion Table with Verified-Only Credits column
  const semesterTableRows = semesters
    .map((sem) => {
      return `
        <tr class="border-b border-[#E2E8F0] dark:border-slate-800 last:border-b-0 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 align-top">
          <td class="px-4 py-3.5 font-medium text-[15px] text-[#0F172A] dark:text-slate-100 whitespace-nowrap">
            Sem ${escapeHtml(sem.sem)}
            ${sem.isRS ? `<span class="block text-[13px] font-normal text-[#64748B] dark:text-slate-400">Residential</span>` : ""}
          </td>
          <td class="px-4 py-3.5 font-mono text-sm tabular-nums text-[#334155] dark:text-slate-300 whitespace-nowrap">
            ${sem.total}
          </td>
          <td class="px-4 py-3.5 text-sm text-[#334155] dark:text-slate-300">
            <div class="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mb-0.5">${sem.done}</div>
            <div class="text-[13px] text-[#64748B] dark:text-slate-400 leading-relaxed">
              ${sem.doneNames.length ? escapeHtml(sem.doneNames.join(", ")) : "None"}
            </div>
          </td>
          <td class="px-4 py-3.5 text-sm text-[#334155] dark:text-slate-300">
            <div class="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-slate-100 mb-0.5">${sem.remaining}</div>
            <div class="text-[13px] text-[#64748B] dark:text-slate-400 leading-relaxed">
              ${sem.pendingNames.length ? escapeHtml(sem.pendingNames.join(", ")) : `<span class="text-emerald-700 dark:text-emerald-400 font-medium">All completed</span>`}
            </div>
          </td>
          <td class="px-4 py-3.5 font-mono text-xs tabular-nums text-[#64748B] dark:text-slate-400 whitespace-nowrap">
            ${escapeHtml(sem.creditStats.summaryText)}
          </td>
          <td class="px-4 py-3.5 text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-2.5 justify-end">
              <div class="w-16 h-1.5 bg-[#F1F5F9] dark:bg-slate-800 rounded-full overflow-hidden hidden sm:block">
                <div class="h-full bg-[#10B981] dark:bg-emerald-500 transition-all duration-300" style="width: ${sem.pct}%"></div>
              </div>
              <span class="font-mono text-sm font-semibold tabular-nums text-[#0F172A] dark:text-slate-100">${sem.pct}%</span>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  const softWarnHtml =
    softAdvisories.length === 0
      ? `<p class="text-[15px] text-[#64748B] dark:text-slate-400 leading-relaxed">No pending soft prerequisite advisories in your remaining courses.</p>`
      : `<div class="space-y-3">
          ${softAdvisories
            .slice(0, 8)
            .map(
              (item) => `
                <div class="flex items-start justify-between gap-3 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800 last:border-b-0">
                  <div>
                    <div class="font-heading text-[15px] sm:text-base font-semibold text-[#0F172A] dark:text-slate-100">${escapeHtml(item.displayCode)}</div>
                    <div class="text-[13px] sm:text-sm text-amber-700 dark:text-amber-400 mt-0.5">Recommended SP: <span class="font-mono">${escapeHtml(item.missingSpDisplays.join(", "))}</span></div>
                  </div>
                  <button type="button" data-action="inspect-from-dashboard" data-course-id="${escapeHtml(item.course.id)}"
                    class="min-h-[44px] inline-flex items-center px-3 text-sm font-medium text-[#00529B] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer">
                    Inspect
                  </button>
                </div>`,
            )
            .join("")}
        </div>`;

  return `
    <div class="space-y-7">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="font-heading text-[26px] sm:text-[32px] font-bold tracking-[-0.02em] leading-tight text-[#0F172A] dark:text-white">
            Academic Progress &amp; Analytics
          </h1>
          <p class="text-[15px] sm:text-base text-[#334155] dark:text-slate-400 mt-1 leading-relaxed">
            ${escapeHtml(sequence.programTitle)} · Placement <span class="font-mono font-medium text-[#0F172A] dark:text-slate-200">${escapeHtml(sequence.label)}</span>
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button type="button" data-action="open-reset-dialog"
            class="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-transparent text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap shrink-0 cursor-pointer">
            ${icon("rotateCcw", "w-4 h-4")}
            <span>Reset Track Progress</span>
          </button>
          <button type="button" data-action="navigate" data-view="planner"
            class="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-200 hover:border-[#00529B] whitespace-nowrap shrink-0 cursor-pointer transition-colors">
            ${icon("calendar", "w-4 h-4")}
            <span>Open Planner</span>
          </button>
          <button type="button" data-action="navigate" data-view="roadmap"
            class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-[#00529B] text-white hover:bg-[#003F7A] dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer transition-colors">
            ${icon("sequence", "w-4 h-4")}
            <span>Back to Roadmap</span>
          </button>
        </div>
      </div>

      ${summaryCardsHtml}

      ${chartsRowHtml}

      <!-- Actionable Planning & Blocker Chains -->
      <section aria-label="Course Eligibility and Hard Prerequisite Chains" class="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
          <div class="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                ${icon("checkCircle", "w-5 h-5 text-emerald-700 dark:text-emerald-400")}
                <h2 class="font-heading text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
                  What Can I Take Next
                </h2>
              </div>
              <span class="font-mono text-xs sm:text-[13px] tabular-nums font-semibold text-[#00529B] dark:text-blue-400">
                ${whatCanTakeNext.length} eligible courses
              </span>
            </div>
            <p class="text-xs sm:text-[13px] text-[#64748B] dark:text-slate-400">
              All incomplete curriculum courses whose hard prerequisites are already completed or waived.
            </p>
            <div class="flex flex-wrap items-center gap-1.5">
              ${nextFilterButtonsHtml}
            </div>
          </div>
          ${whatCanTakeNextListHtml}
          ${readyMilestoneNoteHtml}
        </div>

        <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
          <div class="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                ${icon("shieldAlert", "w-5 h-5 text-rose-700 dark:text-rose-400")}
                <h2 class="font-heading text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
                  Remaining Hard-Prerequisite Chains
                </h2>
              </div>
              <span class="font-mono text-xs sm:text-[13px] tabular-nums text-[#64748B] dark:text-slate-400">
                ${prereqChains.totalBlockedCount} courses blocked
              </span>
            </div>
            <p class="text-xs sm:text-[13px] text-[#64748B] dark:text-slate-400">
              Incomplete prerequisites holding back downstream courses. Start with ready-now root blockers to unlock chains.
            </p>
            <div class="flex flex-wrap items-center gap-1.5">
              ${chainFilterButtonsHtml}
            </div>
          </div>
          ${blockerChainsListHtml}
        </div>
      </section>

      <!-- Semester-by-Semester Table -->
      <section class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
        <div class="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-heading text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
            Semester Completion Breakdown
          </h2>
          <span class="font-mono text-[13px] sm:text-sm tabular-nums text-[#64748B] dark:text-slate-400">${overall.completedCount} / ${overall.totalTrackable} courses (${overall.pct}%)</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/50 text-[13px] font-semibold text-[#0F172A] dark:text-slate-300">
                <th class="px-4 py-3">Semester</th>
                <th class="px-4 py-3">Total</th>
                <th class="px-4 py-3">Completed</th>
                <th class="px-4 py-3">Remaining</th>
                <th class="px-4 py-3">Verified Credits</th>
                <th class="px-4 py-3 text-right">Completion</th>
              </tr>
            </thead>
            <tbody>
              ${semesterTableRows}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Advisories & Verified Credit Transparency -->
      <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 sm:p-6">
          <div class="flex items-center gap-2 mb-3.5">
            ${icon("gitBranch", "w-5 h-5 text-[#0EA5E9] dark:text-sky-400")}
            <h2 class="font-heading text-lg sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
              Soft Prerequisite Advisories
            </h2>
          </div>
          ${softWarnHtml}
        </div>

        <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-3.5">
          <div class="flex items-center gap-2">
            ${icon("info", "w-5 h-5 text-[#00529B] dark:text-blue-400")}
            <h2 class="font-heading text-lg sm:text-[22px] font-semibold tracking-[-0.015em] text-[#0F172A] dark:text-white">
              Verified-Credit &amp; Curriculum Policy
            </h2>
          </div>
          <p class="text-[15px] sm:text-base text-[#334155] dark:text-slate-400 leading-relaxed">
            Completion percentages use verified course counts from the BRACU ${escapeHtml(sequence.major)} curriculum (${escapeHtml(sequence.label)}), and credit figures sum strictly verified numeric credits only.
          </p>
          <ul class="text-sm text-[#334155] dark:text-slate-400 space-y-2 list-disc pl-5 leading-relaxed">
            <li><span class="font-mono font-medium text-[#0F172A] dark:text-slate-200">CSE400</span> carries 4 verified credits; <span class="font-mono font-medium text-[#0F172A] dark:text-slate-200">MAT092</span> &amp; <span class="font-mono font-medium text-[#0F172A] dark:text-slate-200">ENG091</span> carry 0 verified non-credit hours when present.</li>
            <li><span class="font-mono font-medium text-[#0F172A] dark:text-slate-200">Pre-Thesis I</span> &amp; <span class="font-mono font-medium text-[#0F172A] dark:text-slate-200">Pre-Thesis II</span> are non-course milestones with no credit hours.</li>
            <li>Courses without verified official credit values are explicitly counted as unverified rather than estimated.</li>
          </ul>
        </div>
      </section>
    </div>
  `;
}
