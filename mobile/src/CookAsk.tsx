import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ask, listRecipes } from './api';
import { StatusBadge } from './badges';
import { DEMO } from './demo';
import { Appear, VoiceBars } from './motion';
import { playAnswerAudio, usePushToTalk } from './recording';
import { s } from './strings';
import { Button, SmallButton } from './ui';
import { border, colors, keycap, text as t } from './theme';
import type { Recipe } from './types';

const CACHE_KEY = 'last_recipes';

/** The first tag is the cuisine (see the structure prompt in backend/app/graph.py). */
const CUISINE: Record<string, { icon: string; color: string }> = {
  Chinese: { icon: '🥟', color: colors.marigold },
  Malay: { icon: '🍚', color: colors.mint },
  Indian: { icon: '🍛', color: colors.lavender },
};
const OTHER = { icon: '🍲', color: colors.butter };

export function CookAsk({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<{ answer: string; transcript: string; audioBase64?: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [recording, setRecording] = useState(false);
  const { begin, end } = usePushToTalk();
  const replayRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    listRecipes()
      .then((rs) => {
        setRecipes(rs);
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify(rs)).catch(() => {});
      })
      .catch(() => {
        // Offline: fall back to the last cached list.
        AsyncStorage.getItem(CACHE_KEY)
          .then((cached) => cached && setRecipes(JSON.parse(cached)))
          .catch(() => {});
      });
  }, []);

  async function sendQuestion(payload: { text?: string; audioUri?: string }) {
    setBusy(true);
    setError('');
    setAnswer(null);
    replayRef.current = null;
    try {
      const res = await ask(payload);
      setAnswer({ answer: res.answer, transcript: res.transcript, audioBase64: res.audio_base64 });
      if (res.audio_base64) replayRef.current = playAnswerAudio(res.audio_base64).replay;
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorAsk);
    } finally {
      setBusy(false);
    }
  }

  async function askByVoice() {
    if (DEMO) return sendQuestion({});
    if (recording) {
      setRecording(false);
      try {
        const uri = await end();
        await sendQuestion({ audioUri: uri });
      } catch (e) {
        setError(e instanceof Error ? e.message : s.errorRecord);
      }
      return;
    }
    setError('');
    try {
      await begin();
      setRecording(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorRecord);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>{s.cookTab} {s.cookTabZh}</Text>
      <Text style={styles.body}>{DEMO ? s.demoAskHint : s.askHint}</Text>
      {!DEMO && <Text style={styles.body}>{s.askHintZh}</Text>}
      <Button
        label={recording ? s.listening : busy ? s.thinking : DEMO ? s.demoAsk : s.askVoice}
        onPress={askByVoice}
        disabled={busy}
        color={recording ? colors.mint : colors.marigold}
      />
      {(recording || busy) && <VoiceBars />}
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder={s.askPlaceholder}
          placeholderTextColor={colors.muted}
          value={question}
          onChangeText={setQuestion}
        />
        <SmallButton
          label={s.ask}
          disabled={busy}
          onPress={() => {
            if (question.trim()) sendQuestion({ text: question.trim() });
          }}
        />
      </View>

      {answer && (
        <Appear style={styles.answerBox}>
          <Text style={styles.answerLabel}>{s.youAsked}</Text>
          <Text style={styles.body}>{answer.transcript}</Text>
          <Text style={styles.answerLabel}>{s.answer}</Text>
          <Text style={styles.answer}>{answer.answer}</Text>
          {replayRef.current && (
            <SmallButton label={s.playAgain} onPress={() => replayRef.current?.()} />
          )}
        </Appear>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.heading2}>{s.vault}</Text>
      {recipes.length === 0 && <Text style={styles.body}>{s.empty}</Text>}
      {recipes.map((r, n) => {
        const cuisine = CUISINE[r.tags[0]] ?? OTHER;
        return (
          <Appear key={r.id} delay={Math.min(n, 6) * 70}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenRecipe(r.id)}
              style={({ pressed }) => [styles.recipe, pressed && { transform: [{ translateY: 3 }] }]}
            >
              <View style={[styles.dish, { backgroundColor: cuisine.color }]}>
                <Text style={styles.dishIcon}>{cuisine.icon}</Text>
              </View>
              <View style={styles.recipeText}>
                <Text style={styles.recipeTitle}>{r.title}</Text>
                <StatusBadge status={r.status} />
              </View>
            </Pressable>
          </Appear>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  heading: { fontSize: t.title, fontWeight: '800', color: colors.ink },
  heading2: { fontSize: t.large, fontWeight: '800', color: colors.ink, marginTop: 12 },
  body: { fontSize: t.body, color: colors.ink },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  input: {
    backgroundColor: colors.card,
    ...border,
    borderRadius: 8,
    padding: 10,
    fontSize: t.body,
    flex: 1,
    minWidth: 160,
  },
  answerBox: {
    backgroundColor: colors.butter,
    ...border,
    borderRadius: 12,
    padding: 14,
    gap: 6,
    ...keycap,
  },
  recipe: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, ...border, borderRadius: 14, padding: 12, ...keycap },
  dish: { width: 60, height: 60, borderRadius: 30, ...border, alignItems: 'center', justifyContent: 'center' },
  dishIcon: { fontSize: 30 },
  recipeText: { flex: 1, gap: 6 },
  recipeTitle: { fontSize: 20, fontWeight: '800', color: colors.ink },
  answerLabel: { fontSize: 16, fontWeight: '800', color: colors.muted },
  answer: { fontSize: t.large, fontWeight: '700', color: colors.ink },
  error: { fontSize: t.body, color: '#B42318', fontWeight: '600' },
});
