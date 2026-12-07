/** Design tokens from MASTER_SHEET.md §3.2 "Whimsical Field-Kit". */
export const colors = {
  canvas: '#DFF1FC',
  ink: '#182232',
  card: '#FFFFFF',
  marigold: '#FBBF24',
  mint: '#80E2AF',
  butter: '#FDF0B8',
  lavender: '#CBC3FA',
  muted: '#5B6B7C',
};

export const text = {
  body: 18,
  large: 22,
  title: 28,
} as const;

/** Hard keycap shadow used on buttons and cards. */
export const keycap = {
  shadowColor: colors.ink,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 4,
} as const;

export const border = { borderWidth: 2, borderColor: colors.ink } as const;
