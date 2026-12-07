import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { scanRecipe } from './api';
import { Button } from './ui';
import { border, colors, keycap, text as t } from './theme';
import type { Recipe } from './types';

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
      setError(e instanceof Error ? e.message : 'Could not pick an image.');
    }
  }

  async function upload(uri: string) {
    setStage('uploading');
    // Progress stages are cosmetic; the backend does vision → structure → audit in one call.
    const timer = setInterval(() => {
      setStage((s) => (s === 'uploading' ? 'reading' : s === 'reading' ? 'structuring' : s === 'structuring' ? 'checking' : s));
    }, 1200);
    try {
      const r = await scanRecipe(uri);
      setRecipe(r);
      setStage('done');
    } catch (e) {
      setStage('error');
      setError(e instanceof Error ? e.message : 'Could not scan that page.');
    } finally {
      clearInterval(timer);  // clear on success AND failure (CC fix H)
    }
  }

  if (stage === 'done' && recipe) {
    return (
      <ScrollView contentContainerStyle={styles.wrap}>
        <Text style={styles.heading}>Page scanned</Text>
        <View style={styles.card}>
          <Text style={styles.title}>{recipe.title}</Text>
          <Text style={styles.body}>
            {recipe.ingredients.length} ingredients · {recipe.steps.length} steps
          </Text>
          <Text style={styles.body}>
            {recipe.questions.filter((q) => q.status === 'open').length > 0
              ? 'Mak has Quick Check questions to answer.'
              : 'Nothing vague found — recipe is verified.'}
          </Text>
        </View>
        <Button label="Open recipe" onPress={() => onOpenRecipe(recipe.id)} />
        <Button
          label="Scan another page"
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
    uploading: 'Uploading page…',
    reading: 'Reading handwriting…',
    structuring: 'Structuring the recipe…',
    checking: 'Checking for vague bits…',
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.heading}>Scan Page</Text>
      <Text style={styles.body}>Photograph one page of Mak's buku, or pick a photo.</Text>
      <Button label="📷 Take photo" onPress={() => pick(true)} />
      <Button label="🖼 Choose photo" onPress={() => pick(false)} color={colors.lavender} />
      {preview && <Image source={{ uri: preview }} style={styles.preview} resizeMode="contain" />}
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
  preview: { width: '100%', height: 300, ...border, borderRadius: 12, backgroundColor: colors.card },
  stage: { fontSize: t.body, fontWeight: '700', color: colors.muted },
  error: { fontSize: t.body, color: '#B42318', fontWeight: '600' },
});
