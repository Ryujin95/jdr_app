export const NEW_DICE_CONFIG = Object.freeze({
  animationDurationMs: 1320,
});

export const D100_LABELS = Object.freeze(Object.fromEntries(
  Array.from({ length: 10 }, (_, index) => [index + 1, String((index + 1) * 10)])
));

export const ROLL_RESULT_DELAY_MS = 1350;
export const ORIENTATION_SETTLE_MS = 200;

export function orientationProgress(elapsed, duration) {
  const progress = Math.max(0, Math.min(1, (elapsed - duration + ORIENTATION_SETTLE_MS) / ORIENTATION_SETTLE_MS));
  return progress * progress * (3 - 2 * progress);
}
