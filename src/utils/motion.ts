/**
 * Shared helpers for reward feedback. Every effect here is opt-out: if the user
 * asked the OS for reduced motion, animations are skipped rather than shortened.
 */

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Short tactile confirmation on devices that support it. Silent no-op elsewhere
 * (desktop, iOS Safari), and skipped under reduced motion.
 */
export function haptic(pattern: number | number[] = 18): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Vibration can throw when the page is not user-activated — never fatal.
  }
}

/** Celebration pattern for milestones: two taps instead of one. */
export const HAPTIC_STAMP = 18;
export const HAPTIC_MILESTONE = [22, 60, 40];
