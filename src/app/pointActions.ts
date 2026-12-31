// What a point's page can do to its point. Each change shows at once; `changed` then redraws and rebooks.
import { resolveDays } from '../core/expiry';
import { dayOne } from '../core/firstDay';
import type { Point, Settings } from '../core/types';
import * as data from '../data/db';
import { deleteRecording } from '../notify/ownVoice';
import type { PointActions } from '../ui/PointSheet';

export function makePointActions(deps: { points: readonly Point[]; settings: () => Settings; close: () => void; changed: () => Promise<void> }): PointActions {
  const { points, close } = deps;
  const act = (fn: () => Promise<unknown>) => async () => {
    const r = await fn();
    await deps.changed();
    return r;
  };
  const first = (id: string) => dayOne(points, deps.settings(), new Date(), id);
  return {
    edit: (id, text) => void act(() => data.editPoint(id, text))(),
    // 1 to 6 days is Daily; more than that is Long-term, the same rule as when a point is added.
    setDays: async (id, days) => {
      const to = resolveDays(days).longTerm ? 'long_term' : 'daily';
      const now = points.find((p) => p.id === id)?.category;
      if (now !== to) return (await act(() => data.movePoint(id, to, first(id), days))()) as boolean;
      if (to === 'daily') await act(() => data.setDays(id, days, first(id)))();
      return true;
    },
    setPrivate: (id, v) => void act(() => data.setPrivate(id, v))(),
    setPace: (id, pace) => void act(() => data.setPace(id, pace))(),
    // A new recording replaces the old file; removing one deletes it.
    setVoice: (id, voice) => {
      const old = points.find((p) => p.id === id)?.voice;
      void act(async () => {
        await data.setVoice(id, voice);
        if (old && old !== voice) deleteRecording(old);
      })();
    },
    putAway: (id) => {
      close();
      void act(() => data.putAway(id))();
    },
    bringBack: async (id) => {
      const ok = (await act(() => data.bringBack(id, first(id)))()) as boolean;
      if (ok) close();
      return ok;
    },
    deleteForGood: (id) => {
      close();
      const voice = points.find((p) => p.id === id)?.voice;
      void act(async () => {
        await data.deleteForGood(id);
        deleteRecording(voice);
      })();
    },
  };
}
