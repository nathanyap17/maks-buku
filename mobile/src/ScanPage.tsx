import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { messageOf, scanRecipe } from './api';
import { DEMO, samplePage } from './demo';
import { DishArt } from './DishArt';
import { Appear, Bob, ScanLine } from './motion';
import { play } from './sound';
import { counts, s } from './strings';
import { border, colors, cuisineColor, display, keycap, TAB_SPACE, text as t } from './theme';
import type { Recipe } from './types';
import { Button, ErrorText } from './ui';

const PREVIEW_HEIGHT = 340;
const STAGES = ['uploading', 'reading', 'structuring', 'checking'] as const;

export function ScanPage({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const [stage, setStage] = useState(-1); // index in STAGES, or -1 when idle
  const [preview, setPreview] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState('');
  const busy = stage >= 0;

  async function pick(useCamera: boolean) {
    setError('');
    try {
      if (useCamera) await ImagePicker.requestCameraPermissionsAsync();
      const result = useCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (!result.canceled && result.assets?.length) await upload(result.assets[0].uri);
    } catch (e) {
      setError(messageOf(e));
    }
  }

  async function upload(uri: string) {
    setPreview(uri);
    setStage(0);
    // Progress stages are cosmetic; the backend does vision → structure → audit in one call.
    const timer = setInterval(() => setStage((n) => Math.min(n + 1, STAGES.length - 1)), 1500);
    try {
      setRecipe(await scanRecipe(uri));
      play('success');
    } catch (e) {
      play('error');
      setError(messageOf(e));
    } finally {
      clearInterval(timer);
      setStage(-1);
    }
  }

  if (recipe) {
    const open = recipe.questions.some((q) => q.status === 'open');
    return (
      <ScrollView contentContainerStyle={styles.wrap}>
        <Text style={styles.title}>{s.scanned}</Text>
        <Appear style={[styles.done, { backgroundColor: cuisineColor(recipe.tags) }]}>
          <Bob>
            <DishArt dish={recipe.dish} size={170} steam />
          </Bob>
          <Text style={styles.doneTitle}>{recipe.title}</Text>
          <Text style={[styles.body, { textAlign: 'center' }]}>{counts.page(recipe.ingredients.length, recipe.steps.length)}</Text>
          <Text style={[styles.body, { textAlign: 'center' }]}>{open ? s.hasQuestions : s.noQuestions}</Text>
        </Appear>
        <Button icon="book" label={s.openRecipe} sound="open" onPress={() => onOpenRecipe(recipe.id)} />
        <Button
          icon="camera"
          label={s.scanAnother}
          color={colors.lavender}
          onPress={() => {
            setPreview(null);
            setRecipe(null);
          }}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title}>{s.scanTitle}</Text>
      <Text style={styles.body}>{DEMO ? s.demoScanHint : s.scanHint}</Text>
      <View style={styles.frame}>
        {preview ? (
          <Image source={{ uri: preview }} style={styles.image} resizeMode="contain" />
        ) : (
          <View style={styles.blank}>
            <View style={styles.margin} />
            {Array.from({ length: 8 }, (_, n) => (
              <View key={n} style={[styles.rule, { width: `${[62, 44, 56, 38, 60, 48, 30, 52][n]}%` }]} />
            ))}
          </View>
        )}
        {busy && <ScanLine height={PREVIEW_HEIGHT} />}
        {([['left', 'top'], ['right', 'top'], ['left', 'bottom'], ['right', 'bottom']] as const).map(([x, y]) => (
          <View
            key={x + y}
            style={[
              styles.corner,
              { [x]: 10, [y]: 10, [x === 'left' ? 'borderLeftWidth' : 'borderRightWidth']: 5, [y === 'top' ? 'borderTopWidth' : 'borderBottomWidth']: 5 },
            ]}
          />
        ))}
      </View>
      {busy ? (
        <View style={{ gap: 12 }} accessibilityLiveRegion="polite">
          <Text style={styles.stage}>{s[STAGES[stage]]}</Text>
          <View style={styles.dots}>
            {STAGES.map((name, n) => (
              <View key={name} style={[styles.dot, n <= stage && { backgroundColor: colors.marigold }]} />
            ))}
          </View>
        </View>
      ) : DEMO ? (
        <Button icon="camera" label={s.demoScan} onPress={() => upload(samplePage)} />
      ) : (
        <>
          <Button icon="camera" label={s.takePhoto} onPress={() => pick(true)} />
          <Button icon="picture" label={s.choosePhoto} onPress={() => pick(false)} color={colors.lavender} />
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 16, paddingBottom: TAB_SPACE },
  title: { ...display, fontSize: t.title, lineHeight: 36 },
  body: { fontSize: t.body, color: colors.ink, lineHeight: 27 },
  frame: { ...border, ...keycap, height: PREVIEW_HEIGHT, borderRadius: 20, backgroundColor: colors.card, overflow: 'hidden', marginBottom: 4 },
  image: { width: '100%', height: '100%' },
  blank: { flex: 1, paddingLeft: 78, paddingTop: 44, gap: 28 },
  margin: { position: 'absolute', left: 60, top: 0, bottom: 0, width: 2, backgroundColor: colors.marginRed },
  rule: { height: 5, borderRadius: 3, backgroundColor: colors.rule },
  corner: { position: 'absolute', width: 34, height: 34, borderColor: colors.ink },
  stage: { ...display, fontSize: t.large, lineHeight: 30 },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { flex: 1, height: 12, borderRadius: 6, ...border, backgroundColor: colors.card },
  done: { ...border, ...keycap, borderRadius: 24, padding: 20, paddingTop: 44, alignItems: 'center', gap: 8 },
  doneTitle: { ...display, fontSize: t.title, lineHeight: 36, textAlign: 'center' },
});
