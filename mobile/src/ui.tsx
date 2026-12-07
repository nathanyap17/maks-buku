import { Pressable, StyleSheet, Text } from 'react-native';

import { border, colors, keycap, text as t } from './theme';

export function Button({
  label,
  onPress,
  disabled,
  color = colors.marigold,
  small,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  small?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: color, opacity: disabled ? 0.5 : 1, marginTop: pressed ? 4 : 0, marginBottom: pressed ? 0 : 4 },
      ]}
    >
      <Text style={[styles.label, small && { fontSize: 16 }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    ...border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    ...keycap,
  },
  label: { fontSize: t.large, fontWeight: '700', color: colors.ink },
});

export function SmallButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        smallStyles.small,
        { opacity: disabled ? 0.5 : 1, marginTop: pressed ? 2 : 0, marginBottom: pressed ? 0 : 2 },
      ]}
    >
      <Text style={smallStyles.smallLabel}>{label}</Text>
    </Pressable>
  );
}

const smallStyles = StyleSheet.create({
  small: {
    ...border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: colors.card,
    ...keycap,
  },
  smallLabel: { fontSize: 16, fontWeight: '700', color: colors.ink },
});
