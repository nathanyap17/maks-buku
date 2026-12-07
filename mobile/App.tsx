import { Baloo2_700Bold } from '@expo-google-fonts/baloo-2/700Bold';
import { useFonts } from 'expo-font';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Animated, BackHandler, KeyboardAvoidingView, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ask } from './src/Ask';
import { Book } from './src/Book';
import { DEMO } from './src/demo';
import { EditRecipe } from './src/EditRecipe';
import { Friends } from './src/Friends';
import { Icon, type IconName } from './src/icons';
import { Ideas } from './src/Ideas';
import { useSpring } from './src/motion';
import { RecipeDetail } from './src/RecipeDetail';
import { ScanPage } from './src/ScanPage';
import { loadSettings, useSettings } from './src/settings';
import { SettingsScreen } from './src/SettingsScreen';
import { SharedIn } from './src/SharedIn';
import { ShareRecipe } from './src/ShareRecipe';
import { prepareSounds } from './src/sound';
import { pair, s, type TextKey } from './src/strings';
import { border, colors, keycap } from './src/theme';
import type { Recipe } from './src/types';
import { Press, useTyping } from './src/ui';

type Tab = 'book' | 'ask' | 'scan' | 'ideas' | 'friends';
/** Screens opened on top of a tab. Back returns to the one below. */
type Screen =
  | { kind: 'recipe'; id: string }
  | { kind: 'edit' | 'share' | 'ideas'; recipe: Recipe }
  | { kind: 'shared'; id: string }
  | { kind: 'settings' };

const TABS: { tab: Tab; icon: IconName; label: TextKey }[] = [
  { tab: 'book', icon: 'book', label: 'bookTab' },
  { tab: 'ask', icon: 'mic', label: 'askTab' },
  { tab: 'scan', icon: 'camera', label: 'scanTab' },
  { tab: 'ideas', icon: 'bulb', label: 'scoutTab' },
  { tab: 'friends', icon: 'friends', label: 'friendsTab' },
];

export default function App() {
  const [fonts, fontError] = useFonts({ Baloo: Baloo2_700Bold });
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') {
      // Browsers would otherwise thicken Baloo, which is already bold.
      document.head.insertAdjacentHTML('beforeend', '<style>*{font-synthesis:none}</style>');
    }
    prepareSounds();
    loadSettings().finally(() => setLoaded(true));
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>{loaded && (fonts || fontError) && <Main />}</View>
    </SafeAreaProvider>
  );
}

function Main() {
  const [tab, setTab] = useState<Tab>('book');
  const [stack, setStack] = useState<Screen[]>([]);
  const [invited, setInvited] = useState('');
  const { awake } = useSettings(); // also redraws all labels when the language changes
  const typing = useTyping();
  const insets = useSafeAreaInsets();
  const top = stack[stack.length - 1];

  const push = (screen: Screen) => setStack((now) => [...now, screen]);
  const pop = useCallback(() => setStack((now) => now.slice(0, -1)), []);
  const open = (id: string) => push({ kind: 'recipe', id });
  const home = () => setStack([]);

  // Wake lock for stove-side use: asking, or reading a recipe.
  const cooking = awake && (top ? top.kind === 'recipe' : tab === 'ask');
  useEffect(() => {
    if (cooking) activateKeepAwakeAsync().catch(() => {});
    else deactivateKeepAwake().catch(() => {});
  }, [cooking]);

  // Android's back button closes the top screen, then returns to the book, then leaves the app.
  // The edit screen adds its own handler, to ask about unsaved changes.
  useEffect(() => {
    if (!top && tab === 'book') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (top) pop();
      else setTab('book');
      return true;
    });
    return () => sub.remove();
  }, [top, tab, pop]);

  // Links from a shared recipe page or an invitation: maksbuku://r/<id>, maksbuku://join/<code>
  useEffect(() => {
    if (DEMO || Platform.OS === 'web') return;
    const follow = (url: string | null) => {
      const [, kind, value] = url?.match(/^maksbuku:\/\/(r|join)\/([A-Za-z0-9]+)/) ?? [];
      if (kind === 'r') setStack([{ kind: 'shared', id: value }]);
      if (kind === 'join') {
        setStack([]);
        setInvited(value);
        setTab('friends');
      }
    };
    Linking.getInitialURL().then(follow).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => follow(e.url));
    return () => sub.remove();
  }, []);

  const hero = top?.kind === 'recipe';
  return (
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS !== 'web'} style={[styles.app, DEMO && styles.demo]}>
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: top && !typing ? insets.bottom : 0 }}>
        {DEMO && (
          <Press flat role="link" onPress={() => Linking.openURL('../')} style={styles.banner}>
            <Text style={styles.bannerText}>{s.demoBanner}</Text>
            <Text style={[styles.bannerText, styles.bannerLink]}>{s.demoBack}</Text>
          </Press>
        )}
        <View style={{ flex: 1 }} key={top ? `${stack.length}${top.kind}${hero ? top.id : ''}` : tab + invited}>
          {top?.kind === 'recipe' ? (
            <RecipeDetail
              id={top.id}
              onBack={pop}
              onEdit={(recipe) => push({ kind: 'edit', recipe })}
              onShare={(recipe) => push({ kind: 'share', recipe })}
              onIdeas={(recipe) => push({ kind: 'ideas', recipe })}
            />
          ) : top?.kind === 'edit' ? (
            <EditRecipe recipe={top.recipe} onDone={pop} onDeleted={home} />
          ) : top?.kind === 'share' ? (
            <ShareRecipe recipe={top.recipe} onBack={pop} />
          ) : top?.kind === 'ideas' ? (
            <Ideas start={top.recipe} onBack={pop} onOpen={(id) => setStack([{ kind: 'recipe', id }])} />
          ) : top?.kind === 'shared' ? (
            <SharedIn shareId={top.id} onBack={pop} onSaved={(id) => setStack([{ kind: 'recipe', id }])} />
          ) : top?.kind === 'settings' ? (
            <SettingsScreen onBack={pop} />
          ) : tab === 'book' ? (
            <Book onOpen={open} onSettings={() => push({ kind: 'settings' })} onScan={() => setTab('scan')} />
          ) : tab === 'ask' ? (
            <Ask />
          ) : tab === 'scan' ? (
            <ScanPage onOpenRecipe={open} />
          ) : tab === 'ideas' ? (
            <Ideas onOpen={open} />
          ) : (
            <Friends invited={invited} onOpen={open} onSettings={() => push({ kind: 'settings' })} />
          )}
        </View>
        {!top && !typing && <TabBar tab={tab} onChange={setTab} bottom={insets.bottom} />}
      </View>
    </KeyboardAvoidingView>
  );
}

/** Floating bar. The highlight slides to the chosen tab; Scan stands out because it starts everything. */
function TabBar({ tab, onChange, bottom }: { tab: Tab; onChange: (t: Tab) => void; bottom: number }) {
  const [width, setWidth] = useState(0);
  const each = width / TABS.length;
  const x = useSpring(TABS.findIndex((i) => i.tab === tab) * each);
  return (
    <View style={[styles.bar, { bottom: Math.max(bottom, 10) + 4 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 4)}>
      {width > 0 && <Animated.View style={[styles.highlight, { width: each - 8, transform: [{ translateX: x }] }]} />}
      {TABS.map((item) => {
        const [label, zh] = pair(item.label);
        const scan = item.tab === 'scan';
        return (
          <Press key={item.tab} flat role="tab" sound="tab" label={label} selected={tab === item.tab} onPress={() => onChange(item.tab)} style={styles.tab}>
            <View style={scan ? styles.scan : styles.icon}>
              <Icon name={item.icon} size={scan ? 34 : 27} />
            </View>
            <Text style={styles.tabLabel} numberOfLines={1} maxFontSizeMultiplier={1.15}>{label}</Text>
            {zh ? <Text style={styles.tabZh} numberOfLines={1} maxFontSizeMultiplier={1.15}>{zh}</Text> : null}
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.canvas },
  demo: { width: '100%', maxWidth: 520, marginHorizontal: 'auto' },
  banner: { backgroundColor: colors.butter, borderBottomWidth: 2, borderBottomColor: colors.ink, paddingHorizontal: 16, paddingVertical: 8 },
  bannerText: { fontSize: 16, color: colors.ink },
  bannerLink: { fontWeight: '700', textDecorationLine: 'underline' },
  bar: { ...border, ...keycap, position: 'absolute', left: 10, right: 10, height: 80, flexDirection: 'row', backgroundColor: colors.card, borderRadius: 26 },
  highlight: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 20, backgroundColor: colors.marigold },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 7 },
  icon: { height: 30, justifyContent: 'center' },
  scan: { ...border, position: 'absolute', top: -33, width: 62, height: 62, borderRadius: 31, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 15, lineHeight: 19, fontWeight: '800', color: colors.ink },
  tabZh: { fontSize: 14, lineHeight: 18, fontWeight: '600', color: colors.ink },
});
