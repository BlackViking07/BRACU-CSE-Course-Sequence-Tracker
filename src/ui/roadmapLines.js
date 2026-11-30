/**
 * SVG connector overlay for the visual course roadmap.
 * Renders clean curved dependency edges between course nodes without modifying
 * academic sequence data.
 */

function getCssVar(name, fallback) {
  try {
    const val = getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim();
    return val || fallback;
  } catch {
    return fallback;
  }
}

export function drawRoadmapConnectors({
  sequence,
  focusCourseId,
  showAllLines = false,
  showSoftLines = true,
}) {
  const canvas = document.getElementById("roadmapCanvas");
  const svg = document.getElementById("roadmapLines");
  if (!canvas || !svg || !sequence) return;

  const width = canvas.scrollWidth;
  const height = canvas.scrollHeight;
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const lineHp = getCssVar("--line-hp", "#DC2626");
  const lineSp = getCssVar("--line-sp", "#D97706");
  const lineUnlock = getCssVar("--line-unlock", "#6366F1");

  svg.innerHTML = `
    <defs>
      <marker id="rm-arr-hp" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L7,3 L0,6 Z" fill="${lineHp}" />
      </marker>
      <marker id="rm-arr-sp" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L7,3 L0,6 Z" fill="${lineSp}" />
      </marker>
      <marker id="rm-arr-unlock" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
        <path d="M0,0 L7,3 L0,6 Z" fill="${lineUnlock}" />
      </marker>
    </defs>
  `;

  if (!focusCourseId && !showAllLines) {
    return;
  }

  const canvasRect = canvas.getBoundingClientRect();
  if (canvasRect.width === 0) return;

  const scaleX = width > 0 ? canvasRect.width / width : 1;
  const scaleY = height > 0 ? canvasRect.height / height : 1;

  const nodeRects = new Map();
  canvas.querySelectorAll("[data-course-card]").forEach((el) => {
    const r = el.getBoundingClientRect();
    nodeRects.set(el.dataset.courseCard, {
      cx: (r.left + r.width / 2 - canvasRect.left) / scaleX,
      top: (r.top - canvasRect.top) / scaleY,
      bottom: (r.bottom - canvasRect.top) / scaleY,
      left: (r.left - canvasRect.left) / scaleX,
      right: (r.right - canvasRect.left) / scaleX,
      cy: (r.top + r.height / 2 - canvasRect.top) / scaleY,
    });
  });

  const edges = [];

  if (focusCourseId && sequence.courseMap[focusCourseId]) {
    const focus = sequence.courseMap[focusCourseId];
    (focus.hp || []).forEach((pid) => {
      edges.push({ src: pid, tgt: focus.id, kind: "hp", active: true });
    });
    if (showSoftLines) {
      (focus.sp || []).forEach((pid) => {
        edges.push({ src: pid, tgt: focus.id, kind: "sp", active: true });
      });
    }
    (focus.unlocksHp || []).forEach((cid) => {
      edges.push({ src: focus.id, tgt: cid, kind: "unlock-hp", active: true });
    });
    if (showSoftLines) {
      (focus.unlocksSp || []).forEach((cid) => {
        edges.push({ src: focus.id, tgt: cid, kind: "unlock-sp", active: true });
      });
    }
  } else if (showAllLines) {
    sequence.semesters.forEach((sem) => {
      sem.courses.forEach((c) => {
        (c.hp || []).forEach((pid) => {
          edges.push({ src: pid, tgt: c.id, kind: "hp", active: false });
        });
        if (showSoftLines) {
          (c.sp || []).forEach((pid) => {
            edges.push({ src: pid, tgt: c.id, kind: "sp", active: false });
          });
        }
      });
    });
  }

  const ns = "http://www.w3.org/2000/svg";
  edges.forEach((edge, idx) => {
    const src = nodeRects.get(edge.src);
    const tgt = nodeRects.get(edge.tgt);
    if (!src || !tgt) return;

    const sx = src.cx;
    const sy = src.bottom;
    const tx = tgt.cx;
    const ty = tgt.top;

    let d;
    if (Math.abs(sx - tx) < 8) {
      const curveOffset = ((idx % 3) - 1) * 18;
      const my = (sy + ty) / 2;
      d = `M ${sx},${sy} C ${sx + curveOffset},${my} ${tx + curveOffset},${my} ${tx},${ty}`;
    } else {
      const my = (sy + ty) / 2;
      d = `M ${sx},${sy} C ${sx},${my} ${tx},${my} ${tx},${ty}`;
    }

    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke-linecap", "round");

    const isSoft = edge.kind === "sp" || edge.kind === "unlock-sp";
    const isUnlock = edge.kind === "unlock-hp" || edge.kind === "unlock-sp";

    path.setAttribute(
      "stroke",
      isUnlock ? lineUnlock : isSoft ? lineSp : lineHp,
    );
    path.setAttribute("stroke-width", edge.active ? "2.4" : "1.5");
    if (isSoft) {
      path.setAttribute("stroke-dasharray", "6,4");
    }
    path.setAttribute(
      "marker-end",
      isUnlock
        ? "url(#rm-arr-unlock)"
        : isSoft
          ? "url(#rm-arr-sp)"
          : "url(#rm-arr-hp)",
    );
    path.setAttribute("opacity", edge.active ? "0.92" : "0.28");

    svg.appendChild(path);
  });
}
