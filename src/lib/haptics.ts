/**
 * Haptic feedback for touch interactions.
 *
 * Backed by the Vibration API, which is Android/Chromium-only — iOS Safari has
 * no `navigator.vibrate` and there is no polyfill worth shipping. Every call is
 * therefore a no-op on unsupported platforms, and callers must treat haptics as
 * a progressive enhancement: never gate behaviour on it, never await it.
 */

/**
 * Semantic feedback intents. Callers pick an intent, not a duration, so the
 * whole app stays consistent when the timings get tuned.
 */
export type HapticIntent =
  /** Something was picked up / a control engaged. */
  | "select"
  /** A drag committed, a value snapped into place. */
  | "commit"
  /** A destructive or rejected action. */
  | "warn";

/** Durations in ms. Arrays alternate vibrate/pause. */
const PATTERNS: Record<HapticIntent, number | number[]> = {
  select: 10,
  commit: 18,
  warn: [24, 40, 24],
};

/**
 * Fire a haptic pulse. Safe to call unconditionally — returns `false` when the
 * platform has no vibration motor, when the browser refuses (e.g. the document
 * has never been interacted with), or when the user asked for reduced motion.
 *
 * @returns whether a pulse was actually dispatched
 *
 * @example
 * onDragStart={() => haptic("select")}
 */
export function haptic(intent: HapticIntent = "select"): boolean {
  if (typeof navigator === "undefined") return false;
  if (typeof navigator.vibrate !== "function") return false;

  // Vibration is motion. Users who opt out of animation generally do not want
  // their phone buzzing either.
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return false;
  }

  try {
    return navigator.vibrate(PATTERNS[intent]);
  } catch {
    // Some browsers throw instead of returning false when blocked by policy.
    return false;
  }
}
