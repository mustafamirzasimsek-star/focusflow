/** Maintain the existing optical motion window without re-arming a timer on every scroll event. */
export function createUltraMotionBudget(
  now: () => number,
  schedule: (callback: () => void, delay: number) => number,
  cancel: (timer: number) => void,
  setBusy: (busy: boolean) => void,
) {
  let timer: number | undefined;
  let deadline = 0, wake = 0;
  const arm = (delay: number) => {
    wake = deadline;
    timer = schedule(expire, delay);
  };
  function expire() {
    const remaining = deadline - now();
    if (remaining > 0) { arm(remaining); return; }
    timer = undefined;
    setBusy(false);
  }
  return {
    extend(duration: number) {
      deadline = now() + duration;
      if (timer === undefined) {
        setBusy(true);
      } else if (deadline >= wake) {
        return;
      } else {
        // A wheel/scroll settling window can be shorter than a dock transition window.
        cancel(timer);
      }
      arm(duration);
    },
    reset() {
      if (timer === undefined) return;
      cancel(timer);
      timer = undefined;
      setBusy(false);
    },
  };
}
