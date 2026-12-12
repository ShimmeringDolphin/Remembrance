// Where feedback goes. Both are plain text kept in one place so they are easy to change.
/** The address on the store listing. It is shown inside the app (the email row opens a message to it), so anyone can read it. */
export const FEEDBACK_EMAIL = 'sky.smruti@gmail.com';
/** A link to the short survey (for example a Google Form). Empty: the survey row is not shown. */
export const SURVEY_URL: string = 'https://forms.gle/Ndiyk1ZK5fVLGBoc7';

/** Shown on the About page wherever the real text is not known yet. Search for it before a release: `PENDING_ABOUT` lists what is still open. */
export const PENDING = 'XYABCD';
/** Link to the privacy-policy page. Shown as a button once it starts with https://, otherwise as plain text. */
export const PRIVACY_POLICY = 'https://sites.google.com/view/memory-sky/privacy-policy';
/** The line after "Made by". */
/** The official name, the same in every language: the store, the website and the privacy page use it. The Hindi and Gujarati names are in `languages/` and `strings.ts`. */
export const BRAND = 'Memory Sky';
export const MADE_BY = 'Shimmering Dolphin';
/** The line after "Hindi and Gujarati reviewed by". */
export const TRANSLATION_REVIEW = 'Shimmering Dolphin';
