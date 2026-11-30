import { CATEGORIES } from "../data/constants.js";
import {
  getCategoryMeta,
  getCourseDisplayCode,
  isCourseDone,
} from "./courseHelpers.js";

const CATEGORY_SVG_COLORS = Object.freeze({
  program: { light: "#2563EB", dark: "#60A5FA" },
  school: { light: "#4F46E5", dark: "#818CF8" },
  gened: { light: "#D97706", dark: "#FBBF24" },
  "gened-nc": { light: "#64748B", dark: "#94A3B8" },
  elective: { light: "#0D9488", dark: "#2DD4BF" },
  thesis: { light: "#7C3AED", dark: "#A78BFA" },
});

/**
 * Computes strictly verified-only credit statistics for a list of courses.
 * Follows the same verified-credits-only rule as Phase 3:
 * - Excludes optional deferred slots and non-course milestones (Pre-Thesis I/II).
 * - Deduplicates by course.id.
 * - Counts numeric credits ONLY when course.creditVerified === true.
 * - Never invents or extrapolates credits for unverified courses.
 */
export function computeVerifiedCreditStats(
  courses,
  configState = null,
  { filter = "all" } = {},
) {
  const seen = new Set();
  let courseCount = 0;
  let verifiedCredits = 0;
  let verifiedCourseCount = 0;
  let unverifiedCourseCount = 0;

  for (const course of courses || []) {
    if (!course || seen.has(course.id)) continue;
    seen.add(course.id);

    if (course.isOptionalDeferred || course.isMilestone) continue;

    const done = configState ? isCourseDone(course.id, configState) : false;
    if (filter === "done" && !done) continue;
    if (filter === "remaining" && done) continue;

    courseCount += 1;
    if (
      course.creditVerified === true &&
      typeof course.credits === "number" &&
      Number.isFinite(course.credits)
    ) {
      verifiedCredits += course.credits;
      verifiedCourseCount += 1;
    } else {
      unverifiedCourseCount += 1;
    }
  }

  const unverifiedLabel =
    unverifiedCourseCount > 0
      ? `${unverifiedCourseCount} ${unverifiedCourseCount === 1 ? "course" : "courses"} with unverified credits`
      : null;

  let summaryText = "0 courses";
  if (courseCount === 0) {
    summaryText = "0 verified credits";
  } else if (unverifiedCourseCount === 0) {
    summaryText = `${verifiedCredits} verified ${verifiedCredits === 1 ? "credit" : "credits"}`;
  } else if (verifiedCredits > 0) {
    summaryText = `${verifiedCredits} verified ${verifiedCredits === 1 ? "credit" : "credits"} · ${unverifiedLabel}`;
  } else {
    summaryText = unverifiedLabel;
  }

  return {
    courseCount,
    verifiedCredits,
    verifiedCourseCount,
    unverifiedCourseCount,
    unverifiedLabel,
    summaryText,
  };
}

function getCourseVerifiedCreditBadge(course) {
  if (course.isMilestone) {
    return { text: "Milestone (Not a course)", verified: false };
  }
  if (
    course.creditVerified === true &&
    typeof course.credits === "number" &&
    Number.isFinite(course.credits)
  ) {
    if (course.credits === 0) {
      return { text: "0 cr (non-credit)", verified: true };
    }
    return { text: `${course.credits} cr (verified)`, verified: true };
  }
  return { text: "Credits unverified", verified: false };
}

/**
 * Computes remaining hard-prerequisite blocker chains across all uncompleted courses.
 * For each uncompleted node X that directly hard-blocks at least one remaining course:
 * - directBlockedIds / directBlockedCourses: immediate downstream dependents missing X
 * - transitiveBlockedIds / transitiveBlockedCount: all remaining courses reachable from X
 * - maxChainDepth: longest remaining HP chain length starting at X
 * - sampleChains: representative chains e.g. [X, Y, Z, ...]
 * - isReadyRoot: true if X itself has all HPs completed (can be taken right now to unlock the chain)
 */
export function computeRemainingPrereqChains(sequence, configState) {
  const allNodes = sequence.semesters
    .flatMap((s) => s.courses)
    .filter((c) => !c.isOptionalDeferred);

  const remainingMap = new Map();
  allNodes.forEach((course) => {
    if (!isCourseDone(course.id, configState)) {
      remainingMap.set(course.id, course);
    }
  });

  // Build adjacency among remaining nodes: blockerId -> direct blocked courseIds
  const directChildren = new Map();
  for (const course of remainingMap.values()) {
    for (const pid of course.hp || []) {
      if (!remainingMap.has(pid)) continue;
      if (!directChildren.has(pid)) {
        directChildren.set(pid, []);
      }
      directChildren.get(pid).push(course.id);
    }
  }

  // Build chains for every blocker that directly blocks >= 1 remaining course
  const chains = [];
  for (const [blockerId, directIds] of directChildren.entries()) {
    const blocker = remainingMap.get(blockerId);
    if (!blocker) continue;

    // BFS for full transitive remaining reach
    const visited = new Set();
    const queue = [...directIds];
    while (queue.length > 0) {
      const cur = queue.shift();
      if (visited.has(cur)) continue;
      visited.add(cur);
      for (const nxt of directChildren.get(cur) || []) {
        if (!visited.has(nxt)) {
          queue.push(nxt);
        }
      }
    }

    // Memoized DFS for longest path depth & sample longest chain paths (DAG safe)
    const depthMemo = new Map();
    const getDepthAndPath = (nodeId, stackSet = new Set()) => {
      if (depthMemo.has(nodeId)) return depthMemo.get(nodeId);
      const children = (directChildren.get(nodeId) || []).filter(
        (cid) => !stackSet.has(cid),
      );
      if (children.length === 0) {
        const leaf = { depth: 0, path: [nodeId] };
        depthMemo.set(nodeId, leaf);
        return leaf;
      }
      const nextStack = new Set(stackSet);
      nextStack.add(nodeId);
      let best = { depth: 0, path: [nodeId] };
      for (const cid of children) {
        const sub = getDepthAndPath(cid, nextStack);
        if (sub.depth + 1 > best.depth) {
          best = { depth: sub.depth + 1, path: [nodeId, ...sub.path] };
        }
      }
      depthMemo.set(nodeId, best);
      return best;
    };

    const bestFromBlocker = getDepthAndPath(blockerId);

    // Also collect up to 3 distinct chain paths through direct children
    const samplePaths = [];
    const seenPathKeys = new Set();
    const sortedDirectCourses = directIds
      .map((id) => remainingMap.get(id))
      .filter(Boolean)
      .sort((a, b) => a.semester - b.semester || a.code.localeCompare(b.code));

    for (const child of sortedDirectCourses) {
      const sub = getDepthAndPath(child.id, new Set([blockerId]));
      const fullPath = [blockerId, ...sub.path];
      const key = fullPath.join("->");
      if (!seenPathKeys.has(key)) {
        seenPathKeys.add(key);
        samplePaths.push(fullPath);
      }
      if (samplePaths.length >= 3) break;
    }

    const blockerMissingHpIds = (blocker.hp || []).filter(
      (pid) => !isCourseDone(pid, configState),
    );
    const isReadyRoot = blockerMissingHpIds.length === 0;

    chains.push({
      blocker,
      blockerId,
      blockerDisplay: getCourseDisplayCode(blocker, configState?.text),
      isReadyRoot,
      blockerMissingHpIds,
      blockerMissingHpDisplays: blockerMissingHpIds.map((pid) =>
        getCourseDisplayCode(
          sequence.courseMap[pid] || { id: pid, code: pid },
          configState?.text,
        ),
      ),
      directBlockedIds: sortedDirectCourses.map((c) => c.id),
      directBlockedCourses: sortedDirectCourses,
      directBlockedCount: sortedDirectCourses.length,
      transitiveBlockedIds: Array.from(visited),
      transitiveBlockedCount: visited.size,
      maxChainDepth: bestFromBlocker.depth,
      longestPathIds: bestFromBlocker.path,
      samplePaths,
    });
  }

  // Sort: actionable ready roots first, then largest downstream impact, then earlier semester
  chains.sort((a, b) => {
    if (a.isReadyRoot !== b.isReadyRoot) return a.isReadyRoot ? -1 : 1;
    if (b.transitiveBlockedCount !== a.transitiveBlockedCount) {
      return b.transitiveBlockedCount - a.transitiveBlockedCount;
    }
    if (b.directBlockedCount !== a.directBlockedCount) {
      return b.directBlockedCount - a.directBlockedCount;
    }
    return a.blocker.semester - b.blocker.semester;
  });

  // Also index every remaining locked course with all unmet HPs blocking it
  const lockedCourses = allNodes
    .filter((c) => !isCourseDone(c.id, configState))
    .map((c) => {
      const missingHpIds = (c.hp || []).filter(
        (pid) => !isCourseDone(pid, configState),
      );
      return {
        course: c,
        displayCode: getCourseDisplayCode(c, configState?.text),
        missingHpIds,
      };
    })
    .filter((item) => item.missingHpIds.length > 0);

  return {
    chains,
    lockedCourses,
    totalBlockedCount: lockedCourses.length,
    totalBlockerCount: chains.length,
    readyRootBlockerCount: chains.filter((c) => c.isReadyRoot).length,
    deepChainCount: chains.filter((c) => c.maxChainDepth >= 2).length,
  };
}

/**
 * Computes full progress analytics for the Progress & Analytics view.
 */
export function computeProgressAnalytics(sequence, configState) {
  const allNodes = sequence.semesters.flatMap((s) => s.courses);
  const trackableCourses = allNodes.filter(
    (c) => !c.isOptionalDeferred && !c.isMilestone,
  );
  const completedCourses = trackableCourses.filter((c) =>
    isCourseDone(c.id, configState),
  );
  const remainingCourses = trackableCourses.filter(
    (c) => !isCourseDone(c.id, configState),
  );

  const pct =
    trackableCourses.length > 0
      ? Math.round((completedCourses.length / trackableCourses.length) * 100)
      : 0;

  const overallCredits = computeVerifiedCreditStats(trackableCourses);
  const completedCredits = computeVerifiedCreditStats(
    trackableCourses,
    configState,
    { filter: "done" },
  );
  const remainingCredits = computeVerifiedCreditStats(
    trackableCourses,
    configState,
    { filter: "remaining" },
  );

  // Category breakdown (matching existing trackable/milestone counts + verified-only credits)
  const categories = Object.keys(CATEGORIES)
    .map((catKey) => {
      const matching = allNodes.filter(
        (c) => c.cat === catKey && !c.isOptionalDeferred,
      );
      const done = matching.filter((c) => isCourseDone(c.id, configState)).length;
      const meta = getCategoryMeta(catKey);
      const svgPalette = CATEGORY_SVG_COLORS[catKey] || CATEGORY_SVG_COLORS.program;
      const catCreditStats = computeVerifiedCreditStats(matching);
      const catDoneCreditStats = computeVerifiedCreditStats(
        matching,
        configState,
        { filter: "done" },
      );

      return {
        id: catKey,
        label: meta.label,
        swatchBg: meta.swatchBg,
        accentText: meta.accentText,
        svgColorLight: svgPalette.light,
        svgColorDark: svgPalette.dark,
        total: matching.length,
        done,
        remaining: matching.length - done,
        pct:
          matching.length > 0 ? Math.round((done / matching.length) * 100) : 0,
        creditStats: catCreditStats,
        doneCreditStats: catDoneCreditStats,
      };
    })
    .filter((row) => row.total > 0);

  // Semester breakdown with verified-only credits
  const semesters = sequence.semesters.map((semEntry) => {
    const trackable = semEntry.courses.filter(
      (c) => !c.isOptionalDeferred && !c.isMilestone,
    );
    const doneList = trackable.filter((c) => isCourseDone(c.id, configState));
    const pendingList = trackable.filter((c) => !isCourseDone(c.id, configState));
    const readyList = pendingList.filter((c) =>
      (c.hp || []).every((pid) => isCourseDone(pid, configState)),
    );
    const semPct =
      trackable.length > 0
        ? Math.round((doneList.length / trackable.length) * 100)
        : 0;

    return {
      sem: semEntry.sem,
      isRS: semEntry.isRS,
      total: trackable.length,
      done: doneList.length,
      remaining: pendingList.length,
      readyCount: readyList.length,
      pct: semPct,
      courses: semEntry.courses,
      doneNames: doneList.map((c) => getCourseDisplayCode(c, configState?.text)),
      pendingNames: pendingList.map((c) =>
        getCourseDisplayCode(c, configState?.text),
      ),
      creditStats: computeVerifiedCreditStats(trackable),
    };
  });

  // Remaining hard-prerequisite chains
  const prereqChains = computeRemainingPrereqChains(sequence, configState);
  const blockerLookup = new Map(
    prereqChains.chains.map((ch) => [ch.blockerId, ch]),
  );

  // "What Can I Take Next": all remaining non-deferred courses whose HPs are 100% done
  const whatCanTakeNext = trackableCourses
    .filter((c) => {
      if (isCourseDone(c.id, configState)) return false;
      return (c.hp || []).every((pid) => isCourseDone(pid, configState));
    })
    .map((course) => {
      const cat = getCategoryMeta(course.cat);
      const missingSpDisplays = (course.sp || [])
        .filter((pid) => !isCourseDone(pid, configState))
        .map((pid) =>
          getCourseDisplayCode(
            sequence.courseMap[pid] || { id: pid, code: pid },
            configState?.text,
          ),
        );
      const chainInfo = blockerLookup.get(course.id);

      return {
        course,
        displayCode: getCourseDisplayCode(course, configState?.text),
        categoryId: course.cat,
        categoryLabel: cat.label,
        accentText: cat.accentText,
        creditBadge: getCourseVerifiedCreditBadge(course),
        missingSpDisplays,
        directUnlockCount: chainInfo ? chainInfo.directBlockedCount : 0,
        transitiveUnlockCount: chainInfo ? chainInfo.transitiveBlockedCount : 0,
      };
    });

  // Eligible milestones (e.g. Pre-Thesis I/II when ready) shown informatively
  const readyMilestones = allNodes
    .filter((c) => {
      if (!c.isMilestone || c.isOptionalDeferred) return false;
      if (isCourseDone(c.id, configState)) return false;
      return (c.hp || []).every((pid) => isCourseDone(pid, configState));
    })
    .map((c) => ({
      course: c,
      displayCode: getCourseDisplayCode(c, configState?.text),
      chainInfo: blockerLookup.get(c.id) || null,
    }));

  const softAdvisories = allNodes
    .filter((c) => {
      if (isCourseDone(c.id, configState) || c.isOptionalDeferred) return false;
      return (c.sp || []).some((pid) => !isCourseDone(pid, configState));
    })
    .map((c) => ({
      course: c,
      displayCode: getCourseDisplayCode(c, configState?.text),
      missingSpDisplays: (c.sp || [])
        .filter((pid) => !isCourseDone(pid, configState))
        .map((pid) =>
          getCourseDisplayCode(
            sequence.courseMap[pid] || { id: pid, code: pid },
            configState?.text,
          ),
        ),
    }));

  return {
    overall: {
      totalTrackable: trackableCourses.length,
      completedCount: completedCourses.length,
      remainingCount: remainingCourses.length,
      pct,
      overallCredits,
      completedCredits,
      remainingCredits,
    },
    categories,
    semesters,
    whatCanTakeNext,
    readyMilestones,
    prereqChains,
    softAdvisories,
  };
}
