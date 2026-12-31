// Calm Study, Sky look: mist by day, deep teal-night by night. Every colour the app uses comes from here.
// Daily points are haldi (turmeric gold) and Long-term points are peacock, everywhere they appear.
import type { Category } from '../core/types';

export interface Theme {
  background: string;
  surface: string;
  /** Lists that float above the page (the ⋮ menu): lighter than the page in dark mode so they lift off it. */
  raised: string;
  text: string;
  muted: string;
  line: string;
  soft: string;
  scrim: string;
  sky: string;
  star: string;
  /** A symbol on a `star` coloured fill. */
  onStar: string;
  /** Headings on the Sky page. */
  skyHead: string;
  skyText: string;
  daily: string;
  dailySoft: string;
  longTerm: string;
  longTermSoft: string;
  /** Segmented controls and switch tracks. */
  chip: string;
  /** The day line and idle strokes. */
  thread: string;
  /** Text in the Daily / Long-term colour (the fill colours are too light for text). */
  dailyInk: string;
  longInk: string;
  /** Main buttons are plain ink; `onButton` is the text on them. */
  button: string;
  onButton: string;
  /** A gold star on a main button. */
  onButtonStar: string;
  /** Text on a button or chip filled with the Daily / Long-term colour. */
  onDaily: string;
  onLong: string;
  /** A card on the Sky page. */
  skyCard: string;
  /** The band of sky at the top of Home and setup, by day and while Asleep, and the stars on it. Its text is `skyHead` and `skyText`. */
  band: string;
  bandNight: string;
  bandStar: string;
  /** Text on a moment card (cards keep a light ground in both themes). */
  cardText: string;
  /** First-run tip cards stand apart from the page and its cards: a night card by day, a starlight card by night. */
  tip: string;
  tipText: string;
  /** The OK button on a tip card, and the text on it. */
  tipButton: string;
  onTipButton: string;
}

export const light: Theme = {
  background: '#EEF2F1',
  surface: '#FFFFFF',
  raised: '#FFFFFF',
  text: '#15212B',
  muted: '#4B5965',
  line: '#D2DCDA',
  soft: '#E0E7E5',
  scrim: 'rgba(20, 22, 30, 0.45)',
  sky: '#101A33',
  star: '#FFF0C2',
  onStar: '#101A33',
  skyHead: '#EEF0FA',
  skyText: '#C3C8E2',
  daily: '#E0A030',
  dailySoft: '#FBEFD6',
  longTerm: '#0F6F75',
  longTermSoft: '#DCEFEE',
  chip: '#E0E7E5',
  thread: '#B9C6C4',
  dailyInk: '#8A5800',
  longInk: '#0F6F75',
  button: '#15212B',
  onButton: '#FFFFFF',
  onButtonStar: '#F0B451',
  onDaily: '#15212B',
  onLong: '#FFFFFF',
  skyCard: '#1C2848',
  band: '#17405A',
  bandNight: '#0B1228',
  bandStar: '#F0B451',
  cardText: '#15212B',
  tip: '#1C2848',
  tipText: '#EEF0FA',
  tipButton: '#FFF0C2',
  onTipButton: '#101A33',
};

export const dark: Theme = {
  background: '#0D1519',
  surface: '#16222A',
  raised: '#263744',
  text: '#E6EEEC',
  muted: '#9DACB2',
  line: '#26343C',
  soft: '#1C2A32',
  scrim: 'rgba(0, 0, 0, 0.6)',
  sky: '#070C1C',
  star: '#FFF0C2',
  onStar: '#101A33',
  skyHead: '#EEF0FA',
  skyText: '#C3C8E2',
  daily: '#F0B451',
  dailySoft: '#2E2614',
  longTerm: '#3DB6B9',
  longTermSoft: '#10302F',
  chip: '#1C2A32',
  thread: '#33454E',
  dailyInk: '#F3C77A',
  longInk: '#6CCFD1',
  button: '#E6EEEC',
  onButton: '#0D1519',
  onButtonStar: '#8A5800',
  onDaily: '#0D1519',
  onLong: '#0D1519',
  skyCard: '#131B33',
  band: '#123347',
  bandNight: '#070C1C',
  bandStar: '#F0B451',
  cardText: '#E6EEEC',
  tip: '#FFF0C2',
  tipText: '#101A33',
  tipButton: '#101A33',
  onTipButton: '#FFF0C2',
};

export const themeFor = (scheme: string | null | undefined): Theme => (scheme === 'dark' ? dark : light);

export const tint = (theme: Theme, c: Category) => (c === 'daily' ? theme.daily : theme.longTerm);
/** Ink for text in a category's colour, and the text colour for a fill of it. */
export const tintInk = (theme: Theme, c: Category) => (c === 'daily' ? theme.dailyInk : theme.longInk);
export const onTint = (theme: Theme, c: Category) => (c === 'daily' ? theme.onDaily : theme.onLong);
export const tintSoft = (theme: Theme, c: Category) => (c === 'daily' ? theme.dailySoft : theme.longTermSoft);

/** Android notification accent colour for a reminder. */
export const categoryColour = (c: Category) => (c === 'daily' ? light.daily : light.longTerm);

/** The Sky symbol: three stars that dim with distance. Cream in front, bronze behind, dusky violet furthest back. */
export const SKY_MARK = { five: '#FFF0C2', four: '#C79A5B', three: '#8F8CC8' } as const;
