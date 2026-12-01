// A safety net around one spoken part. The phone's speech engine can be closed by Android and then never
// answer: the library calls neither "done" nor "error", so a card waiting for the voice would wait for ever.
// This calls `done` itself if the voice has not started in `startMs`, or has not finished in `maxMs`.
export interface SpeechGuard {
  /** Call from the engine's onStart. */
  started(): void;
  /** Call from onDone, onStopped and onError. Runs `done` once, and clears the timers. */
  finish(): void;
}

export function guardSpeech(done: () => void, startMs: number, maxMs: number): SpeechGuard {
  let over = false;
  let startTimer: ReturnType<typeof setTimeout> | undefined;
  let maxTimer: ReturnType<typeof setTimeout> | undefined;
  const finish = () => {
    if (over) return;
    over = true;
    clearTimeout(startTimer);
    clearTimeout(maxTimer);
    done();
  };
  startTimer = setTimeout(finish, startMs);
  maxTimer = setTimeout(finish, maxMs);
  return {
    started: () => clearTimeout(startTimer),
    finish,
  };
}

/** How long a part of this many characters may take at most: generous for slow voices, never unbounded. */
export const maxSpeechMs = (chars: number): number => Math.min(60000, 6000 + chars * 250);
/** How long the engine has to start speaking before it counts as not answering. */
export const START_SPEECH_MS = 5000;
