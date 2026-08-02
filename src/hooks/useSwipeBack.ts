import { type RefObject, useEffect } from "react";

/** Minimum horizontal travel, in px, before a swipe counts. */
const MIN_DISTANCE = 90;
/** Vertical slop. Beyond this the user was scrolling, not swiping. */
const MAX_DRIFT = 45;
/** A flick, not a slow drag — a slow horizontal drag is usually a selection. */
const MAX_DURATION_MS = 600;
/**
 * Ignore gestures that begin in the OS edge zone. iOS Safari and Android
 * Chrome both claim the left edge for their own back gesture; firing ours too
 * would pop a history entry *and* clear the selection.
 */
const EDGE_EXCLUSION = 48;

/**
 * Elements that own horizontal pointer movement themselves. `touch-none` is
 * how dnd-kit draggables opt out of browser panning in this codebase.
 */
const INTERACTIVE_SELECTOR = [
  '[role="slider"]',
  'input[type="range"]',
  ".touch-none",
  "[data-swipe-back-ignore]",
].join(",");

interface SwipeBackOptions {
  /** Gesture is only armed while true (e.g. mobile detail view is open). */
  enabled: boolean;
  /** Invoked on a completed left-to-right swipe. */
  onSwipeBack: () => void;
}

/**
 * useSwipeBack — swipe left-to-right to go back, for the mobile detail view.
 *
 * This matters most in the installed PWA: `display: standalone` has no browser
 * chrome, so the on-screen back button is the *only* way out of a detail pane.
 *
 * The gesture is deliberately conservative. It bails when the touch starts in
 * the OS edge zone, inside a horizontally scrollable region, or on a control
 * that handles its own horizontal drag — all of which would otherwise produce
 * a back-navigation the user did not ask for.
 */
export function useSwipeBack(
  ref: RefObject<HTMLElement | null>,
  { enabled, onSwipeBack }: SwipeBackOptions
): void {
  useEffect(() => {
    const node = ref.current;
    if (!enabled || !node) return;

    let startX = 0;
    let startY = 0;
    let startedAt = 0;
    let armed = false;

    const hasHorizontalScroll = (from: EventTarget | null): boolean => {
      let el = from instanceof Element ? from : null;
      while (el && el !== node) {
        if (el.scrollWidth > el.clientWidth) {
          const overflowX = getComputedStyle(el).overflowX;
          if (overflowX === "auto" || overflowX === "scroll") return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const handleTouchStart = (event: TouchEvent) => {
      armed = false;
      if (event.touches.length !== 1) return;

      const touch = event.touches[0];
      if (touch.clientX < EDGE_EXCLUSION) return;

      const target = event.target;
      if (target instanceof Element && target.closest(INTERACTIVE_SELECTOR)) {
        return;
      }
      if (hasHorizontalScroll(target)) return;

      startX = touch.clientX;
      startY = touch.clientY;
      startedAt = Date.now();
      armed = true;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!armed) return;
      // A second finger means pinch-zoom; abandon.
      if (event.touches.length !== 1) armed = false;
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (!armed) return;
      armed = false;

      const touch = event.changedTouches[0];
      if (!touch) return;

      const deltaX = touch.clientX - startX;
      const deltaY = Math.abs(touch.clientY - startY);
      if (deltaX < MIN_DISTANCE) return;
      if (deltaY > MAX_DRIFT) return;
      if (Date.now() - startedAt > MAX_DURATION_MS) return;

      onSwipeBack();
    };

    const handleTouchCancel = () => {
      armed = false;
    };

    node.addEventListener("touchstart", handleTouchStart, { passive: true });
    node.addEventListener("touchmove", handleTouchMove, { passive: true });
    node.addEventListener("touchend", handleTouchEnd, { passive: true });
    node.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      node.removeEventListener("touchstart", handleTouchStart);
      node.removeEventListener("touchmove", handleTouchMove);
      node.removeEventListener("touchend", handleTouchEnd);
      node.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [enabled, onSwipeBack, ref]);
}
