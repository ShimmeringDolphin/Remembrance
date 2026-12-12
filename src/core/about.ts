// What the About page still has to fill in, so the open items are easy to find before a release.
import { PENDING } from '../config.ts';

export interface AboutInfo {
  privacyPolicy: string;
  madeBy: string;
  translationReview: string;
}

/** The names of the About items still showing the placeholder. */
export const pendingAbout = (info: AboutInfo, placeholder: string = PENDING): string[] =>
  Object.entries(info)
    .filter(([, v]) => v === placeholder)
    .map(([k]) => k);

/** True for a link the phone can open (https only). */
export const isWebLink = (v: string): boolean => /^https:\/\/\S+$/.test(v);
