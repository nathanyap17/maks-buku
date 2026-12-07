import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ask, listRecipes } from './api';
import { playAnswerAudio, usePushToTalk } from './recording';
import { Button, SmallButton } from './ui';
import { border, colors, keycap, text as t } from './theme';
import type { Recipe } from './types';

const CACHE_KEY = 'last_recipes';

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
      setError(e instanceof Error ? e.message : 'Could not ask. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function askByVoice() {
    if (recording) {
      setRecording(false);
      try {
        const uri = await end();
        await sendQuestion({ audioUri: uri });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Recording failed.');
      }
      return;
    }
    setError('');
    try {
      await begin();
      setRecording(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not record audio.');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.heading}>Cook & Ask</Text>
      <Text style={styles.body}>Tap the mic, ask Mak's question out loud, tap again to hear the answer.</Text>
      <Button
        label={recording ? '⏺ Listening… tap to ask' : busy ? 'Thinking…' : '🎤 Ask by voice'}
        onPress={askByVoice}
        disabled={busy}
        color={colors.marigold}
      />
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="Or type a question…"
          value={question}
          onChangeText={setQuestion}
        />
        <SmallButton
          label="Ask"
          onPress={() => {
            if (question.trim()) sendQuestion({ text: question.trim() });
          }}
        />
      </View>

      {answer && (
        <View style={styles.answerBox}>
          <Text style={styles.answerLabel}>You asked:</Text>
          <Text style={styles.body}>{answer.transcript}</Text>
          <Text style={styles.answerLabel}>Answer:</Text>
          <Text style={styles.answer}>{answer.answer}</Text>
          {replayRef.current && (
            <SmallButton label="🔊 Play again" onPress={() => replayRef.current?.()} />
          )}
        </View>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.heading2}>Family vault</Text>
      {recipes.length === 0 && <Text style={styles.body}>No recipes yet. Scan a page first.</Text>}
      {recipes.map((r) => (
        <SmallButton key={r.id} label={`${r.title}${r.status === 'verified' ? '  ✓' : '  …'}`} onPress={() => onOpenRecipe(r.id)} />
      ))}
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
  answerLabel: { fontSize: 14, fontWeight: '800', color: colors.muted },
  answer: { fontSize: t.large, fontWeight: '700', color: colors.ink },
  error: { fontSize: t.body, color: '#B42318', fontWeight: '600' },
});
