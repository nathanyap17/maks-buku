import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { scanRecipe } from './api';
import { DEMO, samplePage } from './demo';
import { Appear, ScanLine } from './motion';
import { s } from './strings';
import { Button } from './ui';
import { border, colors, keycap, text as t } from './theme';
import type { Recipe } from './types';

const PREVIEW_HEIGHT = 320;

type Stage = 'pick' | 'uploading' | 'reading' | 'structuring' | 'checking' | 'done' | 'error';

export function ScanPage({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const [stage, setStage] = useState<Stage>('pick');
  const [preview, setPreview] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState('');

  async function pick(useCamera: boolean) {
    setError('');
    try {
      const permission =
        useCamera
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        // Web may not need explicit permission; continue and let the picker decide.
      }
      const result = useCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      setPreview(asset.uri);
      await upload(asset.uri);
    } catch (e) {
      setStage('error');
      setError(e instanceof Error ? e.message : s.errorScan);
    }
  }

  async function upload(uri: string) {
    setStage('uploading');
    // Progress stages are cosmetic; the backend does vision → structure → audit in one call.
    const timer = setInterval(() => {
      setStage((now) => (now === 'uploading' ? 'reading' : now === 'reading' ? 'structuring' : now === 'structuring' ? 'checking' : now));
    }, 1200);
    try {
      const r = await scanRecipe(uri);
      setRecipe(r);
      setStage('done');
    } catch (e) {
      setStage('error');
      setError(e instanceof Error ? e.message : s.errorScan);
    } finally {
      clearInterval(timer);  // clear on success AND failure (CC fix H)
    }
  }

  if (stage === 'done' && recipe) {
    return (
      <ScrollView contentContainerStyle={styles.wrap}>
        <Text style={styles.heading}>{s.scanned}</Text>
        <Appear style={styles.card}>
          <Text style={styles.title}>{recipe.title}</Text>
          <Text style={styles.body}>
            {s.counts(recipe.ingredients.length, recipe.steps.length)}
          </Text>
          <Text style={styles.body}>
            {recipe.questions.filter((q) => q.status === 'open').length > 0
              ? s.hasQuestions
              : s.noQuestions}
          </Text>
        </Appear>
        <Button label={s.openRecipe} onPress={() => onOpenRecipe(recipe.id)} />
        <Button
          label={s.scanAnother}
          onPress={() => {
            setStage('pick');
            setPreview(null);
            setRecipe(null);
          }}
          color={colors.lavender}
        />
      </ScrollView>
    );
  }

  const stageLabels: Record<Exclude<Stage, 'pick' | 'done' | 'error'>, string> = {
    uploading: s.uploading,
    reading: s.reading,
    structuring: s.structuring,
    checking: s.checking,
  };

  const busy = stage !== 'pick' && stage !== 'error';

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.heading}>{s.scanTab} {s.scanTabZh}</Text>
      <Text style={styles.body}>
        {DEMO ? s.demoScanHint : s.scanHint}
      </Text>
      {!DEMO && <Text style={styles.body}>{s.scanHintZh}</Text>}
      {DEMO ? (
        <Button
          label={s.demoScan}
          disabled={stage !== 'pick'}
          onPress={() => {
            setPreview(samplePage);
            upload(samplePage);
          }}
        />
      ) : (
        <>
          <Button label={s.takePhoto} disabled={busy} onPress={() => pick(true)} />
          <Button label={s.choosePhoto} disabled={busy} onPress={() => pick(false)} color={colors.lavender} />
        </>
      )}
      {preview && (
        <View style={styles.preview}>
          <Image source={{ uri: preview }} style={styles.previewImage} resizeMode="contain" />
          {busy && <ScanLine height={PREVIEW_HEIGHT} />}
        </View>
      )}
      {stage !== 'pick' && stage !== 'done' && stage !== 'error' && (
        <Text style={styles.stage}>{stageLabels[stage]}</Text>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  heading: { fontSize: t.title, fontWeight: '800', color: colors.ink },
  body: { fontSize: t.body, color: colors.ink },
  title: { fontSize: t.large, fontWeight: '800', color: colors.ink },
  card: { backgroundColor: colors.card, ...border, borderRadius: 12, padding: 14, gap: 8, ...keycap },
  preview: { width: '100%', height: PREVIEW_HEIGHT, ...border, borderRadius: 12, backgroundColor: colors.card, overflow: 'hidden' },
  previewImage: { width: '100%', height: '100%' },
  stage: { fontSize: t.body, fontWeight: '700', color: colors.muted },
  error: { fontSize: t.body, color: '#B42318', fontWeight: '600' },
});
