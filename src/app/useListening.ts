// "Listen to all my points": plays every live, non-private point, one after another.
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { listenQueue, listenSteps } from '../core/moment';
import type { Language, Point } from '../core/types';
import { say, speakAll, speechDown, stopAll } from '../notify/voice';

/** Quiet between two points when listening to all of them, so one does not run into the next. */
const LISTEN_GAP_MS = 1000;

/** `language` is a function, so a run that is already playing uses the newest choice. */
export function useListening(points: readonly Point[], language: () => Language, speechDownText: string) {
  const [listening, setListening] = useState(false);
  const listenRun = useRef(0);

  const stop = useCallback(() => {
    listenRun.current++;
    setListening(false);
    stopAll();
  }, []);

  // Each run of points goes to the phone's voice at once, in order, and it reads them one after
  // another (waiting for each one stopped after the first point on some phones). Points recorded
  // in the user's own voice play one by one in between.
  const toggle = () => {
    if (listening) return stop();
    const steps = listenSteps(listenQueue(points));
    if (steps.length === 0) return;
    const run = ++listenRun.current;
    // Silence from a lost link to the speech engine looks like a bug, so say so (once per tap).
    void speechDown().then((d) => d && steps.some((s) => s.kind !== 'own') && listenRun.current === run && Alert.alert(speechDownText));
    stopAll();
    setListening(true);
    const next = (i: number) => {
      if (listenRun.current !== run) return;
      if (i >= steps.length) return stop();
      const step = steps[i];
      if (step.kind === 'own') return say(step.point, language(), () => next(i + 1));
      speakAll(step.points.map((p) => p.text), language(), () => next(i + 1), LISTEN_GAP_MS);
    };
    next(0);
  };

  return { listening, toggle, stop };
}
