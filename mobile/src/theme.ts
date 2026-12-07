/** Design tokens from MASTER_SHEET.md §3.2 "Whimsical Field-Kit". */
export const colors = {
  canvas: '#DFF1FC',
  ink: '#182232',
  card: '#FFFFFF',
  marigold: '#FBBF24',
  mint: '#80E2AF',
  mintPale: '#E6FAEF',
  butter: '#FDF0B8',
  lavender: '#CBC3FA',
  lavenderPale: '#EFECFE',
  muted: '#46566A',
  rule: '#CFE4F2',
  marginRed: '#D9534F',
  pen: '#23408E',
  error: '#B42318',
};

export const text = {
  small: 16,
  body: 18,
  large: 22,
  title: 28,
  hero: 34,
} as const;

/** Baloo 2 for headings, as on the landing page. Chinese falls back to the phone's own font, in bold. */
export const display = { fontFamily: 'Baloo', fontWeight: '700', color: colors.ink } as const;

/** Hard keycap shadow used on buttons and cards (react-native-web and Android 9+ both draw boxShadow). */
export const keycap = { boxShadow: `0px 4px 0px ${colors.ink}` } as const;

export const border = { borderWidth: 2, borderColor: colors.ink } as const;

/** Space the floating tab bar covers at the bottom of a tab screen. */
export const TAB_SPACE = 130;

/** The first tag is the cuisine (see the structure prompt in backend/app/graph.py). */
export const CUISINES = ['Chinese', 'Malay', 'Indian', 'Nyonya', 'Sabah', 'Sarawak', 'Other'] as const;
const CUISINE_COLOR: Record<string, string> = {
  Chinese: colors.marigold,
  Malay: colors.mint,
  Indian: colors.lavender,
  Nyonya: '#F9B4C4',
  Sabah: '#9AD8F0',
  Sarawak: '#F6C98F',
};
export const cuisineColor = (tags: string[]) => CUISINE_COLOR[tags[0]] ?? colors.butter;
