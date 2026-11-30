import { icon } from "./icons.js";

export const NOTIFICATION_DURATION_MS = 8000;
const NOTIFICATION_EXIT_MS = 180;

const TONE_STYLES = Object.freeze({
  info: {
    card: "bg-[#172B4D] text-[#F1F5F9] border-[#2563EB] dark:bg-[#1E293B] dark:border-[#60A5FA]/60",
    track: "bg-[#0B1220]/70",
    bar: "bg-[#60A5FA]",
    closeBtn: "text-blue-200 hover:text-white hover:bg-white/10",
  },
  warn: {
    card: "bg-[#78350F] text-[#FEF3C7] border-[#D97706] dark:bg-[#451A03] dark:border-[#F59E0B]/70",
    track: "bg-black/30",
    bar: "bg-[#FBBF24]",
    closeBtn: "text-amber-200 hover:text-white hover:bg-white/10",
  },
  error: {
    card: "bg-[#7F1D1D] text-[#FEE2E2] border-[#DC2626] dark:bg-[#450A0A] dark:border-[#EF4444]/70",
    track: "bg-black/30",
    bar: "bg-[#F87171]",
    closeBtn: "text-red-200 hover:text-white hover:bg-white/10",
  },
  success: {
    card: "bg-[#14532D] text-[#DCFCE7] border-[#16A34A] dark:bg-[#052E16] dark:border-[#22C55E]/70",
    track: "bg-black/30",
    bar: "bg-[#4ADE80]",
    closeBtn: "text-emerald-200 hover:text-white hover:bg-white/10",
  },
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Reusable notification manager with independent 8-second auto-dismiss timers,
 * smooth linear countdown bars, and manual dismissal cleanup.
 */
export function createNotificationManager({
  containerEl = null,
  durationMs = NOTIFICATION_DURATION_MS,
  exitMs = NOTIFICATION_EXIT_MS,
  scheduleTimeout = (fn, ms) => setTimeout(fn, ms),
  cancelTimeout = (id) => clearTimeout(id),
} = {}) {
  const entries = new Map();
  let seq = 0;

  function finalizeRemove(id) {
    const entry = entries.get(id);
    if (!entry) return;

    if (entry.autoTimer !== null) {
      cancelTimeout(entry.autoTimer);
      entry.autoTimer = null;
    }
    if (entry.exitTimer !== null) {
      cancelTimeout(entry.exitTimer);
      entry.exitTimer = null;
    }
    if (entry.el && entry.el.parentNode) {
      entry.el.parentNode.removeChild(entry.el);
    }
    entry.el = null;
    entries.delete(id);
  }

  function dismiss(id, { immediate = false } = {}) {
    const entry = entries.get(id);
    if (!entry || entry.dismissed) return false;

    entry.dismissed = true;
    if (entry.autoTimer !== null) {
      cancelTimeout(entry.autoTimer);
      entry.autoTimer = null;
    }

    if (!entry.el || immediate || exitMs <= 0) {
      finalizeRemove(id);
      return true;
    }

    const barEl = entry.el.querySelector(".toast-countdown-bar");
    if (barEl) {
      barEl.style.animationPlayState = "paused";
    }

    entry.el.classList.remove("opacity-100", "translate-y-0");
    entry.el.classList.add("opacity-0", "translate-y-2", "pointer-events-none");
    entry.exitTimer = scheduleTimeout(() => finalizeRemove(id), exitMs);
    return true;
  }

  function notify(message, tone = "info") {
    const id = `toast-${++seq}`;
    const safeTone = TONE_STYLES[tone] ? tone : "info";
    const styles = TONE_STYLES[safeTone];

    const entry = {
      id,
      message: String(message ?? ""),
      tone: safeTone,
      durationMs,
      dismissed: false,
      autoTimer: null,
      exitTimer: null,
      el: null,
    };

    if (containerEl && typeof document !== "undefined") {
      const card = document.createElement("div");
      card.setAttribute("data-notification-id", id);
      card.setAttribute("data-tone", safeTone);
      card.setAttribute("role", safeTone === "error" ? "alert" : "status");
      card.setAttribute("aria-atomic", "true");
      card.className =
        `pointer-events-auto w-full rounded-md border shadow-lg overflow-hidden transition-all duration-200 opacity-0 translate-y-2 ${styles.card}`;

      card.innerHTML = `
        <div class="flex items-center gap-2.5 pl-4 pr-1.5 py-2 text-sm sm:text-[15px] font-medium">
          <span class="flex-1 py-1 leading-snug break-words">${escapeHtml(entry.message)}</span>
          <button type="button"
            data-action="dismiss-notification"
            data-notification-id="${id}"
            aria-label="Dismiss notification"
            class="shrink-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded transition-colors cursor-pointer ${styles.closeBtn}">
            ${icon("close", "w-4 h-4")}
          </button>
        </div>
        <div class="h-[3px] w-full ${styles.track}" aria-hidden="true">
          <div class="h-full w-full ${styles.bar} toast-countdown-bar" style="animation-duration: ${durationMs}ms;"></div>
        </div>
      `;

      containerEl.appendChild(card);
      entry.el = card;

      // Trigger smooth enter transition on next frame
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          if (!entry.dismissed && entry.el) {
            entry.el.classList.remove("opacity-0", "translate-y-2");
            entry.el.classList.add("opacity-100", "translate-y-0");
          }
        });
      } else {
        card.classList.remove("opacity-0", "translate-y-2");
        card.classList.add("opacity-100", "translate-y-0");
      }
    }

    entries.set(id, entry);
    entry.autoTimer = scheduleTimeout(() => dismiss(id), durationMs);
    return id;
  }

  function handleContainerClick(e) {
    const btn = e.target?.closest?.('[data-action="dismiss-notification"]');
    if (!btn) return;
    const id = btn.dataset?.notificationId;
    if (id) {
      dismiss(id, { immediate: true });
    }
  }

  if (containerEl && typeof containerEl.addEventListener === "function") {
    containerEl.addEventListener("click", handleContainerClick);
  }

  function clearAll() {
    Array.from(entries.keys()).forEach((id) => finalizeRemove(id));
  }

  function destroy() {
    clearAll();
    if (containerEl && typeof containerEl.removeEventListener === "function") {
      containerEl.removeEventListener("click", handleContainerClick);
    }
  }

  return {
    notify,
    dismiss,
    clearAll,
    destroy,
    has: (id) => entries.has(id),
    getActiveIds: () => Array.from(entries.keys()),
    getActiveCount: () => entries.size,
  };
}
