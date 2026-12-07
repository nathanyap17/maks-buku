import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from './theme';

const PATHS = {
  book: 'M4 5c3-1.500 6-1 8 .8C14 4 17 3.500 20 5v14c-3-1.500-6-1-8 .8C10 18 7 17.500 4 19zM12 6v13',
  mic: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M8.500 21h7',
  bulb: 'M9 17c0-2-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5.500-3 7.500zM9.500 20.500h5',
  back: 'M14.500 5 7.500 12l7 7',
  close: 'M6 6l12 12M18 6 6 18',
  edit: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500',
  share: 'M21 3 3 10.500l7 3.500 3.500 7zM10 14 21 3',
  up: 'M6 14.500 12 8.500l6 6',
  down: 'M6 9.500l6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  bin: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13',
  undo: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10H9',
  sound: 'M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  web: 'M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17',
  shuffle: 'M4 12a8 8 0 0 1 14-5.200L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.200L4 15M4 20v-5h5',
  picture: 'M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17',
} as const;

export type IconName = keyof typeof PATHS | 'camera' | 'search' | 'friends' | 'gear';

export function Icon({ name, size = 26, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      {name === 'camera' ? (
        <>
          <Path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z" />
          <Circle cx={12} cy={13} r={3.3} />
        </>
      ) : name === 'search' ? (
        <>
          <Circle cx={10.5} cy={10.5} r={6} />
          <Path d="M15 15l5 5" />
        </>
      ) : name === 'friends' ? (
        <>
          <Circle cx={9} cy={8} r={3.5} />
          <Path d="M2.500 20c0-8 13-8 13 0M15.500 5a3.300 3.300 0 0 1 0 6.200M18 14.500c2.300.8 3.500 2.700 3.500 5.500" />
        </>
      ) : name === 'gear' ? (
        <>
          <Path d="M4 7h9M18 7h2M4 17h2M11 17h9" />
          <Rect x={13} y={4.500} width={5} height={5} rx={2.500} />
          <Rect x={6} y={14.500} width={5} height={5} rx={2.500} />
        </>
      ) : (
        <>
          {name === 'web' && <Circle cx={12} cy={12} r={8.500} />}
          <Path d={PATHS[name]} />
        </>
      )}
    </Svg>
  );
}
