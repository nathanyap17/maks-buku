import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';

import { CookAsk } from './src/CookAsk';
import { RecipeDetail } from './src/RecipeDetail';
import { ScanPage } from './src/ScanPage';
import { border, colors, text as t } from './src/theme';

type Tab = 'cook' | 'scan';
type Screen = { kind: 'tabs' } | { kind: 'recipe'; id: string };

function App() {
  const [tab, setTab] = useState<Tab>('cook');
  const [screen, setScreen] = useState<Screen>({ kind: 'tabs' });

  // Wake lock while on the Cook & Ask tab (stove-side use).
  const wakeLock = screen.kind === 'tabs' && tab === 'cook';
  useEffect(() => {
    if (wakeLock) activateKeepAwakeAsync().catch(() => {});
    else deactivateKeepAwake().catch(() => {});
  }, [wakeLock]);

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {screen.kind === 'recipe' ? (
        <RecipeDetail id={screen.id} onBack={() => setScreen({ kind: 'tabs' })} />
      ) : tab === 'cook' ? (
        <CookAsk onOpenRecipe={(id) => setScreen({ kind: 'recipe', id })} />
      ) : (
        <ScanPage onOpenRecipe={(id) => setScreen({ kind: 'recipe', id })} />
      )}
      {screen.kind === 'tabs' && (
        <View style={styles.tabBar}>
          <TabButton label="🍳 Cook & Ask" active={tab === 'cook'} onPress={() => setTab('cook')} />
          <TabButton label="📷 Scan Page" active={tab === 'scan'} onPress={() => setTab('scan')} />
        </View>
      )}
    </View>
  );
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, active && styles.tabActive]}>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: colors.canvas,
    // Safe-area top padding so content sits below the Android status bar (CC fix F).
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight ?? 24 : 0,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 2,
    borderTopColor: colors.ink,
    backgroundColor: colors.card,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  tabActive: { backgroundColor: colors.marigold },
  tabLabel: { fontSize: t.body, fontWeight: '700', color: colors.muted },
  tabLabelActive: { color: colors.ink },
});

export default App;
