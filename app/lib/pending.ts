import { useCallback, useRef, useState } from "react";

/**
 * How long a mocked write pretends to take. Long enough that the in-flight
 * label of each button ("Saving…", "Importing…") is actually readable.
 */
export const MOCK_LATENCY = 450;

/**
 * Runs an action the way a mutation would: the button reports itself busy,
 * then the effect lands. The timer is deliberately not cancelled on unmount —
 * a real write that has left the browser finishes whether or not the dialog
 * that started it is still open.
 */
export function usePending(): [boolean, (done: () => void) => void] {
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  const run = useCallback((done: () => void) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    window.setTimeout(() => {
      busy.current = false;
      setPending(false);
      done();
    }, MOCK_LATENCY);
  }, []);

  return [pending, run];
}

/** The same pause, for a check that resolves inline rather than on a button. */
export function mockDelay() {
  return new Promise<void>((resolve) =>
    window.setTimeout(resolve, MOCK_LATENCY),
  );
}
