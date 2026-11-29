import { icon } from "../icons.js";
import {
  computeSequenceCreditSummary,
  computeSequenceMetrics,
  getCourseDisplayCode,
  isCourseDone,
} from "../courseHelpers.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderProgressView({ sequence, configState }) {
  const metrics = computeSequenceMetrics(sequence, configState);
  const creditSummary = computeSequenceCreditSummary(sequence);

  const summaryCardsHtml = `
    <section aria-label="Overall Progress Summary" class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4" title="${escapeHtml(creditSummary.subNote)}">
        <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total</div>
        <div class="mt-1.5 text-xl sm:text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white">
          ${metrics.totalTrackable} Courses
        </div>
        <div class="mt-0.5 text-xs font-medium tabular-nums ${
          creditSummary.status === "verified"
            ? "font-mono font-semibold text-slate-700 dark:text-slate-200"
            : creditSummary.status === "unverified"
              ? "text-amber-700 dark:text-amber-400"
              : "text-slate-500 dark:text-slate-400"
        }">
          ${escapeHtml(creditSummary.displayLabel)}
        </div>
        <div class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          ${escapeHtml(sequence.major)} (${escapeHtml(sequence.label)})
        </div>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Completed</div>
        <div class="mt-1.5 text-2xl font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">${metrics.completedCount}</div>
        <div class="mt-1 text-xs text-slate-500 dark:text-slate-400">Marked done or waived</div>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Remaining</div>
        <div class="mt-1.5 text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white">${metrics.remainingCount}</div>
        <div class="mt-1 text-xs text-slate-500 dark:text-slate-400">${metrics.recommendedNext.length} available to take now</div>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Overall Progress</div>
        <div class="mt-1.5 flex items-baseline justify-between gap-2">
          <span class="text-2xl font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">${metrics.pct}%</span>
        </div>
        <div class="mt-2 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
          <div class="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300" style="width: ${metrics.pct}%"></div>
        </div>
      </div>
    </section>
  `;

  const categoryCardsHtml = metrics.categories
    .map((cat) => {
      return `
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-xs ${cat.swatchBg} shrink-0"></span>
              <span class="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(cat.label)}</span>
            </div>
            <span class="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">${cat.done} / ${cat.total}</span>
          </div>
          <div class="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
            <div class="h-full ${cat.swatchBg} transition-all duration-300" style="width: ${cat.pct}%"></div>
          </div>
          <div class="mt-1.5 text-right text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">${cat.pct}%</div>
        </div>
      `;
    })
    .join("");

  const semesterTableRows = metrics.semesters
    .map((sem) => {
      const trackableCourses = sem.courses.filter(
        (c) => !c.isOptionalDeferred && !c.isMilestone,
      );
      const doneNames = trackableCourses
        .filter((c) => isCourseDone(c.id, configState))
        .map((c) => getCourseDisplayCode(c, configState.text));
      const pendingNames = trackableCourses
        .filter((c) => !isCourseDone(c.id, configState))
        .map((c) => getCourseDisplayCode(c, configState.text));

      return `
        <tr class="border-b border-slate-200 dark:border-slate-800 last:border-b-0 hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top">
          <td class="px-4 py-3 font-semibold text-sm text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Sem ${escapeHtml(sem.sem)}
            ${sem.isRS ? `<span class="block text-[11px] font-normal text-slate-500 dark:text-slate-400">Residential</span>` : ""}
          </td>
          <td class="px-4 py-3 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
            ${sem.total}
          </td>
          <td class="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
            <div class="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mb-0.5">${sem.done}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">
              ${doneNames.length ? escapeHtml(doneNames.join(", ")) : "None"}
            </div>
          </td>
          <td class="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
            <div class="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mb-0.5">${sem.remaining}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">
              ${pendingNames.length ? escapeHtml(pendingNames.join(", ")) : `<span class="text-emerald-700 dark:text-emerald-400 font-medium">All completed</span>`}
            </div>
          </td>
          <td class="px-4 py-3 text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-2 justify-end">
              <div class="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden hidden sm:block">
                <div class="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300" style="width: ${sem.pct}%"></div>
              </div>
              <span class="font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">${sem.pct}%</span>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  const allSoftWarnings = sequence.semesters
    .flatMap((s) => s.courses)
    .filter((c) => {
      if (isCourseDone(c.id, configState) || c.isOptionalDeferred) return false;
      const missingSp = (c.sp || []).filter((pid) => !isCourseDone(pid, configState));
      return missingSp.length > 0;
    });

  const softWarnHtml =
    allSoftWarnings.length === 0
      ? `<p class="text-sm text-slate-500 dark:text-slate-400">No pending soft prerequisite advisories in your remaining courses.</p>`
      : `<div class="space-y-2.5">
          ${allSoftWarnings
            .slice(0, 8)
            .map((c) => {
              const missingSp = c.sp
                .filter((pid) => !isCourseDone(pid, configState))
                .map((pid) => sequence.courseMap[pid]?.code || pid)
                .join(", ");
              return `
                <div class="flex items-start justify-between gap-3 py-2 border-b border-slate-200 dark:border-slate-800 last:border-b-0">
                  <div>
                    <div class="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(getCourseDisplayCode(c, configState.text))}</div>
                    <div class="text-xs text-amber-700 dark:text-amber-400 mt-0.5">Recommended SP: ${escapeHtml(missingSp)}</div>
                  </div>
                  <button type="button" data-action="inspect-from-dashboard" data-course-id="${escapeHtml(c.id)}"
                    class="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer">
                    Inspect
                  </button>
                </div>`;
            })
            .join("")}
        </div>`;

  return `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Academic Progress Audit</h1>
          <p class="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            ${escapeHtml(sequence.programTitle)} · Placement <span class="font-mono font-medium">${escapeHtml(sequence.label)}</span>
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button type="button" data-action="open-reset-dialog"
            class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap cursor-pointer">
            ${icon("rotateCcw", "w-3.5 h-3.5")}
            <span>Reset Track Progress</span>
          </button>
          <button type="button" data-action="navigate" data-view="roadmap"
            class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0f2447] text-white hover:bg-[#17366a] dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap cursor-pointer">
            ${icon("sequence", "w-4 h-4")}
            <span>Back to Roadmap</span>
          </button>
        </div>
      </div>

      ${summaryCardsHtml}

      <!-- Category Breakdown -->
      <section>
        <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Progress by Curriculum Category</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${categoryCardsHtml}
        </div>
      </section>

      <!-- Semester-by-Semester Table -->
      <section class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <h2 class="text-base font-bold text-slate-900 dark:text-white">Semester Completion Breakdown</h2>
          <span class="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">${metrics.completedCount} / ${metrics.totalTrackable} courses (${metrics.pct}%)</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th class="px-4 py-2.5">Semester</th>
                <th class="px-4 py-2.5">Total</th>
                <th class="px-4 py-2.5">Completed</th>
                <th class="px-4 py-2.5">Remaining</th>
                <th class="px-4 py-2.5 text-right">Completion</th>
              </tr>
            </thead>
            <tbody>
              ${semesterTableRows}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Advisories & Credit Transparency -->
      <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div class="flex items-center gap-2 mb-3">
            ${icon("gitBranch", "w-4 h-4 text-sky-600 dark:text-sky-400")}
            <h2 class="text-base font-bold text-slate-900 dark:text-white">Soft Prerequisite Advisories</h2>
          </div>
          ${softWarnHtml}
        </div>

        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div class="flex items-center gap-2">
            ${icon("info", "w-4 h-4 text-blue-600 dark:text-blue-400")}
            <h2 class="text-base font-bold text-slate-900 dark:text-white">Curriculum &amp; Credit Metadata Note</h2>
          </div>
          <p class="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Progress percentages are calculated directly from course completion counts in the verified BRACU ${escapeHtml(sequence.major)} curriculum (${escapeHtml(sequence.label)}).
          </p>
          <ul class="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 list-disc pl-4">
            <li><span class="font-mono font-semibold text-slate-800 dark:text-slate-200">MAT092</span> &amp; <span class="font-mono font-semibold text-slate-800 dark:text-slate-200">ENG091</span> are explicitly marked 0-credit foundation courses when included in your placement.</li>
            <li><span class="font-mono font-semibold text-slate-800 dark:text-slate-200">Pre-Thesis I</span> &amp; <span class="font-mono font-semibold text-slate-800 dark:text-slate-200">Pre-Thesis II</span> are non-course research milestones and carry no credit hours.</li>
            <li>Numeric credit weights for individual standard courses are omitted where the primary reference curriculum does not specify official verified credit values.</li>
          </ul>
        </div>
      </section>
    </div>
  `;
}
