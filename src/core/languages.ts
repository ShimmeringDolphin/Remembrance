// Which languages the choice shows at once and which wait behind "More languages". A new language goes in MORE.
import type { Language } from './types';

const FIRST: readonly Language[] = ['en', 'hi'];
const MORE: readonly Language[] = ['gu'];

/** The languages to show. The one in use is always there, so nobody has to open the list to see or keep it. */
export const languagesShown = (inUse: Language, open: boolean): Language[] => [...FIRST, ...MORE.filter((l) => open || l === inUse)];

/** Is any language still waiting behind "More languages"? */
export const hasMoreLanguages = (inUse: Language, open: boolean): boolean => languagesShown(inUse, open).length < FIRST.length + MORE.length;
