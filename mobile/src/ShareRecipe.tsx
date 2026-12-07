import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState, type Ref } from 'react';
import { Animated, Easing, Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';

import { getKitchen, messageOf, shareRecipe, stopSharing } from './api';
import { DEMO } from './demo';
import { Mum } from './DishArt';
import { Appear } from './motion';
import { DishPicture } from './photos';
import { play } from './sound';
import { s, shareMessage } from './strings';
import { border, colors, display, text as t } from './theme';
import type { CardStyle, Recipe } from './types';
import { Button, ErrorText, Field, Quiet, Segmented, TopBar } from './ui';

/** Tablecloths. The shared web page (backend/app/share_page.py) uses the same three. */
const LOOK: Record<CardStyle, { a: string; b: string; plate: string }> = {
  market: { a: '#FBBF24', b: '#FDF0B8', plate: '#FBBF24' },
  picnic: { a: '#80E2AF', b: '#E6FAEF', plate: '#80E2AF' },
  night: { a: '#182232', b: '#2B3B57', plate: '#CBC3FA' },
};
// Big enough for any card, which clips it. An SVG pattern covers only part of the card on Android.
const CELL = 24;
const CHECKS = Array.from({ length: 24 * 100 }, (_, n) => [n % 24, Math.floor(n / 24)])
  .filter(([x, y]) => (x + y) % 2 === 0)
  .map(([x, y]) => `M${x * CELL} ${y * CELL}h${CELL}v${CELL}h-${CELL}z`)
  .join('');
const driver = { useNativeDriver: Platform.OS !== 'web' };

/** Dress the recipe up as a card, then send its link or a picture of the card. */
export function ShareRecipe({ recipe: start, onBack }: { recipe: Recipe; onBack: () => void }) {
  const [recipe, setRecipe] = useState(start);
  const [look, setLook] = useState<CardStyle>(start.share_style);
  const [message, setMessage] = useState(start.share_message);
  const [kitchen, setKitchen] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const card = useRef<View>(null);
  const [fly] = useState(() => new Animated.Value(0));
  const [flip] = useState(() => new Animated.Value(0));

  useEffect(() => {
    getKitchen().then((k) => setKitchen(k.name)).catch(() => {});
  }, []);

  /** Turn the card over to its new tablecloth. */
  function choose(next: CardStyle) {
    const half = (toValue: number) => Animated.timing(flip, { toValue, duration: 150, easing: Easing.inOut(Easing.quad), ...driver });
    half(1).start(() => {
      setLook(next);
      half(0).start();
    });
  }

  /** The card lifts off, then a fresh one is there. */
  function launch() {
    play('send');
    Animated.sequence([
      Animated.timing(fly, { toValue: 1, duration: 420, easing: Easing.in(Easing.back(1.6)), ...driver }),
      Animated.timing(fly, { toValue: 0, duration: 0, delay: 250, ...driver }),
    ]).start();
  }

  async function run(job: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await job();
    } catch (e) {
      play('error');
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  const sendLink = () =>
    run(async () => {
      const made = await shareRecipe(recipe.id, look, message.trim());
      setRecipe(made.recipe);
      launch();
      if (DEMO) return setNotice(s.demoShare);
      if (Platform.OS === 'web') return setNotice(made.url);
      await Share.share({ message: shareMessage(recipe.title, message.trim(), made.url) });
    });

  const sendPicture = () =>
    run(async () => {
      const uri = await captureRef(card, { format: 'png', quality: 1 });
      launch();
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: recipe.title });
    });

  const stop = () =>
    run(async () => {
      setRecipe(await stopSharing(recipe.id));
      setNotice(s.stopped);
    });

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <TopBar title={s.shareTitle} backLabel={s.back} onBack={onBack} />
      <Animated.View
        style={{
          zIndex: 1,
          opacity: fly.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [0, -640] }) },
            { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '14deg'] }) },
            { scaleX: flip.interpolate({ inputRange: [0, 1], outputRange: [1, 0.02] }) },
          ],
        }}
      >
        <Card ref={card} recipe={recipe} look={look} kitchen={kitchen} message={message.trim()} />
      </Animated.View>

      <Segmented<CardStyle>
        value={look}
        onChange={choose}
        options={[
          { value: 'market', label: s.market },
          { value: 'picnic', label: s.picnic },
          { value: 'night', label: s.night },
        ]}
      />
      <Field label={s.message} placeholder={s.message} value={message} onChangeText={setMessage} maxLength={100} />

      <Button icon="share" sound={null} label={s.sendLink} disabled={busy} onPress={sendLink} />
      {Platform.OS !== 'web' && <Button icon="picture" sound={null} label={s.sendPicture} color={colors.mint} disabled={busy} onPress={sendPicture} />}
      {notice ? (
        <Appear style={styles.notice}>
          <Text selectable accessibilityLiveRegion="polite" style={styles.noticeText}>{notice}</Text>
        </Appear>
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Text style={styles.small}>{s.shareHint}</Text>
      {recipe.share_id !== '' && (
        <View style={styles.shared}>
          <Text style={styles.sharedText}>{s.isShared}</Text>
          <Quiet icon="close" label={s.stopSharing} onPress={stop} />
        </View>
      )}
    </ScrollView>
  );
}

function Card({ ref, recipe, look, kitchen, message }: { ref: Ref<View>; recipe: Recipe; look: CardStyle; kitchen: string; message: string }) {
  const { a, b, plate } = LOOK[look];
  const shown = recipe.ingredients.slice(0, 5);
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: b }]}>
        <Svg width={CELL * 24} height={CELL * 100}>
          <Path d={CHECKS} fill={a} />
        </Svg>
      </View>
      <View style={styles.paper}>
        <View style={[styles.plate, { backgroundColor: plate }]}>
          <DishPicture recipe={recipe} size={recipe.photo ? 146 : 118} />
        </View>
        <Text style={styles.cardTitle}>{recipe.title}</Text>
        {kitchen !== '' && <Text style={styles.small}>{s.from}: {kitchen}</Text>}
        {message !== '' && (
          <View style={styles.bubble}>
            <Text style={styles.bubbleText}>{message}</Text>
          </View>
        )}
        <View style={styles.lines}>
          {shown.map((i) => (
            <View key={i.id} style={styles.line}>
              <Text style={styles.lineName} numberOfLines={1}>{i.name}</Text>
              <Text style={styles.lineQty} numberOfLines={1}>{i.quantity ?? ''}</Text>
            </View>
          ))}
          {recipe.ingredients.length > shown.length && <Text style={styles.small}>+{recipe.ingredients.length - shown.length}</Text>}
        </View>
        <View style={styles.brandRow}>
          <Mum size={40} />
          <Text style={styles.brand}>Mak’s Buku</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 16, paddingBottom: 48 },
  card: { ...border, borderRadius: 24, overflow: 'hidden', padding: 22, paddingTop: 94 },
  paper: { ...border, backgroundColor: colors.card, borderRadius: 20, padding: 18, paddingTop: 84, alignItems: 'center', gap: 8 },
  plate: { ...border, position: 'absolute', top: -72, width: 146, height: 146, borderRadius: 73, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { ...display, fontSize: 27, lineHeight: 35, textAlign: 'center' },
  bubble: { ...border, backgroundColor: colors.butter, borderRadius: 18, borderBottomLeftRadius: 4, paddingHorizontal: 16, paddingVertical: 10, marginVertical: 4 },
  bubbleText: { fontSize: t.body, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  lines: { alignSelf: 'stretch', gap: 2, alignItems: 'center' },
  line: { flexDirection: 'row', alignSelf: 'stretch', gap: 12, borderBottomWidth: 2, borderColor: colors.rule, paddingVertical: 6 },
  lineName: { flex: 1, fontSize: t.small, color: colors.ink },
  lineQty: { fontSize: t.small, fontWeight: '800', color: colors.pen, maxWidth: '50%' },
  brand: { ...display, fontSize: t.body, lineHeight: 26, color: '#B8403C' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  small: { fontSize: t.small, color: colors.muted, lineHeight: 23 },
  notice: { backgroundColor: colors.mint, borderRadius: 14, padding: 12 },
  noticeText: { fontSize: t.body, fontWeight: '700', color: colors.ink },
  shared: { backgroundColor: colors.lavenderPale, borderRadius: 16, padding: 12, alignItems: 'center' },
  sharedText: { fontSize: t.body, color: colors.ink },
});
