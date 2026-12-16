/** Normalized blink curve. Returns an exact 0 between blinks. */
export function mascotBlinkAt(phase: number, center: number) {
  'worklet';
  const start = center - 0.02;
  const end = center + 0.025;
  if (phase <= start || phase >= end) return 0;
  return phase <= center ? (phase - start) / (center - start) : (end - phase) / (end - center);
}
