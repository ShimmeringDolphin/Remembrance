// Every line symbol the app draws, on one 24 by 24 grid with one stroke, so they read as a family.
// They are never the only label: each button carries an accessibility label, and Help explains them.
import Svg, { Path } from 'react-native-svg';

const PATHS = {
  awake: 'M14.4 4.4a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0zM12 9.3v5.2M12 9.3c-3.2.2-4.2 2.7-7.8 5.2M12 9.3c3.2.2 4.2 2.7 7.8 5.2M12 14.5c-2 2.8-5 3-8.5 5.5h17c-3.5-2.5-6.5-2.7-8.5-5.5',
  asleep: 'M2.5 13h6.5l-6.5 8h6.5M11.5 8h5l-5 6h5M18.5 3h3.7l-3.7 4.5h3.7',
  listen: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4zM17 14h3v6h-3z',
  add: 'M12 5v14M5 12h14',
  sky: 'M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.3l7.1-.7z',
  settings: 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.18V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 7.18 19.73l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0-1.18-2.82H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.27 7.18l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.09V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.18l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0 1.18 2.9H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  forever: 'M12 12c-2-3-3.5-4-5.5-4a4 4 0 0 0 0 8c2 0 3.5-1 5.5-4zm0 0c2 3 3.5 4 5.5 4a4 4 0 0 0 0-8c-2 0-3.5 1-5.5 4z',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  every: 'M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5',
  bell: 'M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0',
  bellOff: 'M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0M4 3l16 18',
  battery: 'M3 8h15v8H3zM21 11v2M6 11v2M9 11v2',
  language: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  back: 'M15 5l-7 7 7 7',
  forward: 'M5 12h14M13 6l6 6-6 6',
  check: 'M5 12.5l5 5L19 7',
  close: 'M6 6l12 12M18 6L6 18',
  minus: 'M6 12h12',
  open: 'M6 9l6 6 6-6',
  quiet: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h8',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  cards: 'M4 8h12v12H4zM8 8V4h12v12h-4',
  sunrise: 'M4 18h16M7 14a5 5 0 0 1 10 0M12 4v3M5 8l1.5 1.5M19 8l-1.5 1.5',
  speak: 'M4 9v6h4l5 4V5L8 9H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  letters: 'M3 18l4.5-12L12 18M4.5 14h6M20 12.5v5.5M20 15.25a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0z',
  backUp: 'M12 15V4M8 8l4-4 4 4M5 14v6h14v-6',
  restore: 'M12 4v11M8 11l4 4 4-4M5 14v6h14v-6',
  box: 'M4 5h16v4H4zM5.5 9v10h13V9M10 13h4',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.8v.1',
  about: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 7.6v.1',
  mail: 'M3 6h18v12H3zM3.5 6.5l8.5 7 8.5-7',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1',
  phone: 'M7 2.5h10v19H7zM11 18.5h2',
  person: 'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM5 20a7 7 0 0 1 14 0',
  leave: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  voice: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
} as const;
/** Filled shapes: play and stop read better solid. */
const SOLID = { review: 'M8 5v14l11-7z', stop: 'M8.5 6.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z' } as const;

export type IconName = keyof typeof PATHS | keyof typeof SOLID;

export function Icon(props: { name: IconName; size?: number; color: string; width?: number }) {
  const { name, size = 24, color, width = 2 } = props;
  const solid = name in SOLID;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path
        d={solid ? SOLID[name as keyof typeof SOLID] : PATHS[name as keyof typeof PATHS]}
        fill={solid ? color : 'none'}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
