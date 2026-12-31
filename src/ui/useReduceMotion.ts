// The phone's reduced-motion setting, read when a screen opens and followed if it changes. Everything that moves asks here first.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** True until the phone has answered, so nothing moves for someone who asked for stillness. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((r) => alive && setReduce(r))
      .catch(() => alive && setReduce(false));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}
