import { StyleSheet, Text, View } from 'react-native';

import { s } from './strings';
import { border, colors, text as t } from './theme';
import type { Provenance, Recipe } from './types';

export function ProvenanceBadge({ provenance }: { provenance: Provenance }) {
  const voice = provenance === 'voice_confirmed';
  return (
    <View style={[styles.badge, { backgroundColor: voice ? colors.mint : colors.canvas }]}>
      <Text style={styles.badgeText}>{voice ? s.voiceConfirmed : s.handwritten}</Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: Recipe['status'] }) {
  return (
    <View style={[styles.badge, { backgroundColor: status === 'verified' ? colors.mint : colors.butter }]}>
      <Text style={styles.badgeText}>{status === 'verified' ? s.verified : s.needsCheck}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    ...border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 14, fontWeight: '700', color: colors.ink },
});
