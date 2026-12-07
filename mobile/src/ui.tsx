import type { ReactNode, Ref } from 'react';
import { useEffect, useState } from 'react';
import {
  Animated, Keyboard, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';

import { Icon, type IconName } from './icons';
import { Appear, useSpring } from './motion';
import { play, type Sound } from './sound';
import { border, colors, display, keycap, text as t } from './theme';

/** True while the on-screen keyboard is open. */
export function useTyping(): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => subs.forEach((sub) => sub.remove());
  }, []);
  return typing;
}

/** Every tappable thing: sinks like a key, makes a sound, and buzzes. */
export function Press({
  onPress, children, style, sound = 'tap', disabled, label, selected, role = 'button', flat,
}: {
  onPress: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  sound?: Sound | null;
  disabled?: boolean;
  label?: string;
  selected?: boolean;
  role?: 'button' | 'tab' | 'link' | 'checkbox';
  flat?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ disabled, ...(role === 'checkbox' ? { checked: selected } : { selected }) }}
      disabled={disabled}
      onPress={() => {
        if (sound) play(sound);
        onPress();
      }}
      style={({ pressed }) => [
        style,
        disabled && { opacity: 0.5 },
        pressed && (flat ? { opacity: 0.65 } : { transform: [{ translateY: 4 }], boxShadow: `0px 0px 0px ${colors.ink}` }),
      ]}
    >
      {children}
    </Pressable>
  );
}

export function Button({
  label, onPress, disabled, color = colors.marigold, icon, small, sound, style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  icon?: IconName;
  small?: boolean;
  sound?: Sound | null;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Press onPress={onPress} disabled={disabled} sound={sound} style={[styles.btn, small && styles.btnSmall, { backgroundColor: color }, style]}>
      {icon && <Icon name={icon} size={small ? 22 : 26} />}
      <Text style={[styles.btnLabel, small && { fontSize: t.body, lineHeight: 24 }]}>{label}</Text>
    </Press>
  );
}

/** Text-only action, for the less common choice. */
export function Quiet({ label, onPress, color = colors.ink, icon, sound }: { label: string; onPress: () => void; color?: string; icon?: IconName; sound?: Sound }) {
  return (
    <Press flat onPress={onPress} sound={sound} style={styles.quiet}>
      {icon && <Icon name={icon} size={22} color={color} />}
      <Text style={[styles.quietLabel, { color }]}>{label}</Text>
    </Press>
  );
}

export function IconButton({
  icon, label, onPress, color = colors.card, size = 48, sound, disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
  sound?: Sound;
  disabled?: boolean;
}) {
  return (
    <Press label={label} onPress={onPress} sound={sound} disabled={disabled} style={[styles.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
      <Icon name={icon} size={size * 0.52} />
    </Press>
  );
}

export function Chip({ label, on, onPress, color = colors.marigold }: { label: string; on: boolean; onPress: () => void; color?: string }) {
  return (
    <Press flat sound="tick" selected={on} onPress={onPress} style={[styles.chip, on && { backgroundColor: color }]}>
      <Text style={styles.chipLabel}>{label}</Text>
    </Press>
  );
}

/** A row of choices with a highlight that slides to the chosen one. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const each = width / options.length;
  const x = useSpring(index * each);
  return (
    <View style={styles.segments} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 4)}>
      {width > 0 && <Animated.View style={[styles.segmentOn, { width: each, transform: [{ translateX: x }] }]} />}
      {options.map((o) => (
        <Press flat key={o.value} role="tab" sound="tick" selected={o.value === value} onPress={() => onChange(o.value)} style={styles.segment}>
          <Text style={[styles.segmentLabel, o.value !== value && { color: colors.muted }]}>{o.label}</Text>
        </Press>
      ))}
    </View>
  );
}

export function Field({ label, style, placeholder, ...props }: TextInputProps & { label?: string; ref?: Ref<TextInput> }) {
  const [focus, setFocus] = useState(false);
  return (
    <TextInput
      accessibilityLabel={label ?? placeholder}
      placeholder={placeholder?.replace('\n', ' ')}
      placeholderTextColor="#5B6B7C"
      {...props}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={[styles.field, focus && { backgroundColor: '#FFFBEA', borderColor: colors.pen }, style]}
    />
  );
}

/** Screen title with a back button, for screens opened on top of a tab. */
export function TopBar({ title, onBack, backLabel, children }: { title?: string; onBack: () => void; backLabel: string; children?: ReactNode }) {
  return (
    <View style={styles.top}>
      <IconButton icon="back" label={backLabel} onPress={onBack} sound="back" />
      <Text style={styles.topTitle} numberOfLines={2}>{title}</Text>
      {children}
    </View>
  );
}

/** A question that slides up from the bottom. */
export function Confirm({
  open, title, yes, no, onYes, onNo,
}: {
  open: boolean;
  title: string;
  yes: string;
  no: string;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onNo} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.shade}>
        <Appear style={styles.sheet}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Button label={no} onPress={onNo} color={colors.mint} />
          <Button label={yes} onPress={onYes} color={colors.card} />
        </Appear>
      </View>
    </Modal>
  );
}

export const ErrorText = ({ children }: { children: string }) =>
  children ? <Text accessibilityLiveRegion="polite" style={styles.error}>{children}</Text> : null;

const styles = StyleSheet.create({
  btn: {
    ...border, ...keycap, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center',
    borderRadius: 16, minHeight: 58, paddingVertical: 10, paddingHorizontal: 20, marginBottom: 4,
  },
  btnSmall: { minHeight: 48, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 14 },
  btnLabel: { ...display, fontSize: 21, lineHeight: 28, textAlign: 'center', flexShrink: 1 },
  quiet: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 48, paddingHorizontal: 12 },
  quietLabel: { fontSize: t.body, fontWeight: '700', textDecorationLine: 'underline', flexShrink: 1, textAlign: 'center' },
  round: { ...border, ...keycap, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  chip: { ...border, minHeight: 44, justifyContent: 'center', borderRadius: 22, paddingHorizontal: 16, backgroundColor: colors.card },
  chipLabel: { fontSize: t.small, fontWeight: '700', color: colors.ink },
  segments: { ...border, flexDirection: 'row', borderRadius: 16, backgroundColor: colors.card, overflow: 'hidden' },
  segmentOn: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: colors.marigold },
  segment: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 4 },
  segmentLabel: { fontSize: t.small, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  field: {
    ...border, backgroundColor: colors.card, borderRadius: 12, minHeight: 50, minWidth: 0, paddingHorizontal: 14, paddingVertical: 10, fontSize: t.body, color: colors.ink,
    ...(Platform.OS === 'web' ? ({ outlineWidth: 0 } as object) : null),
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  topTitle: { ...display, fontSize: 24, lineHeight: 30, flex: 1 },
  shade: { flex: 1, backgroundColor: 'rgba(24,34,50,0.55)', justifyContent: 'flex-end' },
  sheet: { ...border, backgroundColor: colors.butter, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 48, gap: 14, width: '100%', maxWidth: 520, alignSelf: 'center' },
  sheetTitle: { ...display, fontSize: t.large, lineHeight: 30 },
  error: { fontSize: t.body, color: colors.error, fontWeight: '700' },
});
