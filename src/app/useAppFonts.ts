// Bundled fonts: the set for the app language, loaded again whenever the language changes (so choosing Gujarati on the
// first screen works at once), plus the other set once if a saved point needs it (Hindi in a Gujarati app, Gujarati
// elsewhere), so most phones never hold both. Until a set has loaded, the phone's own font is used.
import { loadAsync } from 'expo-font';
import { useEffect, useState } from 'react';

import type { Language, Point } from '../core/types';
import { fontFilesForSet } from '../theme/fontFiles';
import { extraSetsNeeded, type FontSet } from '../theme/fonts';

export function useAppFonts(language: Language, points: readonly Point[]): { ready: boolean; extra: FontSet[] } {
  const ownSet: FontSet = language === 'gu' ? 'gu' : 'lat';
  const extraWanted = extraSetsNeeded(points.map((p) => p.text), language).join();
  const [loadedSets, setLoadedSets] = useState<FontSet[]>([]);
  useEffect(() => {
    let alive = true;
    const wanted: FontSet[] = [ownSet, ...(extraWanted ? (extraWanted.split(',') as FontSet[]) : [])];
    for (const set of wanted) {
      loadAsync(fontFilesForSet(set))
        .then(() => alive && setLoadedSets((cur) => (cur.includes(set) ? cur : [...cur, set])))
        .catch(() => undefined);
    }
    return () => {
      alive = false;
    };
  }, [ownSet, extraWanted]);
  return { ready: loadedSets.includes(ownSet), extra: loadedSets.filter((set) => set !== ownSet) };
}
