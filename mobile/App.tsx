import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { BackHandler, Linking, Platform, Pressable, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';

import { CookAsk } from './src/CookAsk';
import { DEMO } from './src/demo';
import { RecipeDetail } from './src/RecipeDetail';
import { ScanPage } from './src/ScanPage';
import { s } from './src/strings';
import { colors, text as t } from './src/theme';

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

  // Android's back button closes an open recipe instead of the whole app.
  useEffect(() => {
    if (screen.kind !== 'recipe') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setScreen({ kind: 'tabs' });
      return true;
    });
    return () => sub.remove();
  }, [screen.kind]);

  return (
    <View style={[styles.app, DEMO && styles.demo]}>
      <StatusBar style="dark" />
      {DEMO && (
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL('../')} style={styles.banner}>
          <Text style={styles.bannerText}>{s.demoBanner}</Text>
          <Text style={[styles.bannerText, styles.bannerLink]}>{s.demoBack}</Text>
        </Pressable>
      )}
      {screen.kind === 'recipe' ? (
        <RecipeDetail id={screen.id} onBack={() => setScreen({ kind: 'tabs' })} />
      ) : tab === 'cook' ? (
        <CookAsk onOpenRecipe={(id) => setScreen({ kind: 'recipe', id })} />
      ) : (
        <ScanPage onOpenRecipe={(id) => setScreen({ kind: 'recipe', id })} />
      )}
      {screen.kind === 'tabs' && (
        <View style={styles.tabBar}>
          <TabButton label={`🍳 ${s.cookTab}`} zh={s.cookTabZh} active={tab === 'cook'} onPress={() => setTab('cook')} />
          <TabButton label={`📷 ${s.scanTab}`} zh={s.scanTabZh} active={tab === 'scan'} onPress={() => setTab('scan')} />
        </View>
      )}
    </View>
  );
}

function TabButton({ label, zh, active, onPress }: { label: string; zh: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.tab, active && styles.tabActive]}>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
      <Text style={[styles.tabZh, active && styles.tabLabelActive]}>{zh}</Text>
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
  demo: { maxWidth: 520, marginHorizontal: 'auto' },
  banner: { backgroundColor: colors.butter, borderBottomWidth: 2, borderBottomColor: colors.ink, paddingHorizontal: 16, paddingVertical: 10 },
  bannerText: { fontSize: 16, color: colors.ink },
  bannerLink: { fontWeight: '700', textDecorationLine: 'underline' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 2,
    borderTopColor: colors.ink,
    backgroundColor: colors.card,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabZh: { fontSize: 16, color: colors.muted },
  tabActive: { backgroundColor: colors.marigold },
  tabLabel: { fontSize: t.body, fontWeight: '700', color: colors.muted },
  tabLabelActive: { color: colors.ink },
});

export default App;
