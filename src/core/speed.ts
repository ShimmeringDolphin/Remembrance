// Test builds: how long a tapped reminder takes to show and to be read aloud. Times only, never point text; kept in memory.
export interface SpeedRun {
  /** When the app started or came to the front. */
  open: number;
  /** When the app was told which reminder was tapped. */
  tap: number;
  card?: number;
  voice?: number;
}

export function speedLog(keep = 5, clock: () => number = Date.now) {
  let open = clock();
  const runs: SpeedRun[] = [];
  const mark = (what: 'card' | 'voice') => {
    const run = runs[0];
    if (run && run[what] === undefined) run[what] = clock();
  };
  return {
    opened: () => {
      open = clock();
    },
    tapped: () => {
      runs.unshift({ open, tap: clock() });
      runs.length = Math.min(runs.length, keep);
    },
    card: () => mark('card'),
    voice: () => mark('voice'),
    runs: (): readonly SpeedRun[] => runs,
  };
}

/** Seconds from opening the app to each step, as text; "-" when a step has not happened. */
export function speedText(run: SpeedRun): { tap: string; card: string; voice: string } {
  const since = (at?: number) => (at === undefined ? '-' : (Math.max(0, at - run.open) / 1000).toFixed(1));
  return { tap: since(run.tap), card: since(run.card), voice: since(run.voice) };
}

export const speed = speedLog();
