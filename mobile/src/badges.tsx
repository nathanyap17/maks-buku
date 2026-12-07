import { StyleSheet, Text, View } from 'react-native';

import { s } from './strings';
import { colors } from './theme';
import type { Provenance } from './types';

const LOOK: Record<Provenance, { color: string; key: 'handwritten' | 'voiceConfirmed' | 'edited' | 'online' }> = {
  handwritten: { color: colors.canvas, key: 'handwritten' },
  voice_confirmed: { color: colors.mint, key: 'voiceConfirmed' },
  edited: { color: colors.butter, key: 'edited' },
  online: { color: colors.lavender, key: 'online' },
};

/** Where a line came from: her page, her voice, an edit, or a website. */
export function ProvenanceBadge({ provenance }: { provenance: Provenance }) {
  const { color, key } = LOOK[provenance] ?? LOOK.handwritten;
  return <Badge label={s[key]} color={color} />;
}

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink },
});
