// Text and TextInput that draw in the app's fonts (see `theme/fonts.ts`). Until the fonts have loaded, or if they
// fail to, the phone's own font is used, so text is never missing. No timers, no network: the fonts are bundled files.
import { createContext, type Ref, useContext } from 'react';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, type TextInputInstance, type TextInputProps, type TextProps } from 'react-native';

import type { Language } from '../core/types';
import { familyFor, familyOfSet, fontRuns, lineHeightFor, setOfLanguage, type FontSet } from '../theme/fonts';

export const FontContext = createContext<{ language: Language; ready: boolean; extra: FontSet[] }>({ language: 'en', ready: false, extra: [] });

/**
 * React Native clips text to its box, and Hindi and Gujarati signs reach past it on the right, as the dot of નહીં does. This draws them
 * whole there without changing any measurements. Below the last line the phone still cuts, so Gujarati also gets `lineHeightFor`.
 */
const whole = { overflow: 'visible' } as const;

/** What the style's weight and sizes turn into for one font set. The weight is in the font file, so the style's own must not be applied on top. */
function drawnIn(set: FontSet, style: TextProps['style']) {
  const { fontWeight, fontSize, lineHeight } = StyleSheet.flatten(style) ?? {};
  const tall = lineHeightFor(set, fontWeight, fontSize, lineHeight);
  return { fontFamily: familyOfSet(set, fontWeight), fontWeight: 'normal' as const, ...(tall !== undefined && { lineHeight: tall }) };
}

export function Text(props: TextProps) {
  const { language, ready } = useContext(FontContext);
  if (!ready) return <NativeText {...props} style={[whole, props.style]} />;
  return <NativeText {...props} style={[whole, props.style, drawnIn(setOfLanguage(language), props.style)]} />;
}

export function TextInput(props: TextInputProps & { ref?: Ref<TextInputInstance> }) {
  const { language, ready } = useContext(FontContext);
  if (!ready) return <NativeTextInput {...props} />;
  return <NativeTextInput {...props} style={[props.style, { fontFamily: familyFor(language, undefined) }]} />;
}

/** A point's own words: each part is drawn in a font that has its letters, falling back to the phone's font while that set is not loaded. */
export function PointText(props: TextProps & { children: string }) {
  const { language, ready, extra } = useContext(FontContext);
  if (!ready) return <NativeText {...props} style={[whole, props.style]} />;
  const have = (set: FontSet) => set === setOfLanguage(language) || extra.includes(set);
  const runs = fontRuns(props.children, language);
  if (runs.length === 1 && have(runs[0].set)) return <NativeText {...props} style={[whole, props.style, drawnIn(runs[0].set, props.style)]} />;
  const weight = StyleSheet.flatten(props.style)?.fontWeight;
  const { lineHeight } = drawnIn(runs.some((r) => r.set === 'gu' && have('gu')) ? 'gu' : 'lat', props.style);
  return (
    <NativeText {...props} style={[whole, props.style, { fontWeight: 'normal', lineHeight }]}>
      {runs.map((r, i) => (have(r.set) ? <NativeText key={i} style={{ fontFamily: familyOfSet(r.set, weight) }}>{r.text}</NativeText> : r.text))}
    </NativeText>
  );
}
