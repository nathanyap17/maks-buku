import { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { clarify, getRecipe, recipeImageUrl } from './api';
import { ProvenanceBadge, StatusBadge } from './badges';
import { usePushToTalk } from './recording';
import { Button, SmallButton } from './ui';
import { border, colors, keycap, text as t } from './theme';
import type { Recipe } from './types';

export function RecipeDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState('');
  const [showOriginal, setShowOriginal] = useState(false);
  const [recordingQuestionId, setRecordingQuestionId] = useState<string | null>(null);
  const [typedAnswers, setTypedAnswers] = useState<Record<string, string>>({});
  const { begin, end } = usePushToTalk();

  useEffect(() => {
    getRecipe(id)
      .then(setRecipe)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load recipe.'));
  }, [id]);

  async function startVoiceAnswer(questionId: string) {
    setError('');
    try {
      await begin();
      setRecordingQuestionId(questionId);
    } catch (e) {
      setRecordingQuestionId(null);
      setError(e instanceof Error ? e.message : 'Could not record audio.');
    }
  }

  async function finishVoiceAnswer(questionId: string) {
    setRecordingQuestionId(null);
    try {
      const uri = await end();
      const result = await clarify(id, questionId, { audioUri: uri });
      setRecipe(result.recipe);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the answer.');
    }
  }

  async function answerByTyping(questionId: string) {
    setError('');
    const typedAnswer = (typedAnswers[questionId] ?? '').trim();
    if (!typedAnswer) return;
    try {
      const result = await clarify(id, questionId, { text: typedAnswer });
      setRecipe(result.recipe);
      setTypedAnswers((prev) => ({ ...prev, [questionId]: '' }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the answer.');
    }
  }

  if (error && !recipe) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.error}>{error}</Text>
        <Button label="Back" onPress={onBack} color={colors.lavender} />
      </View>
    );
  }
  if (!recipe) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.body}>Loading recipe…</Text>
      </View>
    );
  }

  const openQuestions = recipe.questions.filter((q) => q.status === 'open');

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.wrap}>
      <Button label="← Back" onPress={onBack} color={colors.lavender} small />
      <View style={styles.titleRow}>
        <Text style={styles.title}>{recipe.title}</Text>
        <StatusBadge status={recipe.status} />
      </View>
      {recipe.tags.length > 0 && <Text style={styles.tags}>{recipe.tags.join(' · ')}</Text>}

      {openQuestions.length > 0 && (
        <View style={styles.questionBox}>
          <Text style={styles.questionHeading}>Quick Check — ask Mak:</Text>
          {openQuestions.map((q) => (
            <View key={q.id} style={styles.question}>
              <Text style={styles.body}>{q.text}</Text>
              <SmallButton
                label={recordingQuestionId === q.id ? '⏺ Recording… tap to send' : '🎤 Answer by voice'}
                onPress={() =>
                  recordingQuestionId === q.id
                    ? finishVoiceAnswer(q.id)
                    : startVoiceAnswer(q.id)
                }
              />
              <View style={styles.row}>
                <TextInput
                  style={styles.input}
                  placeholder="Type Mak's answer…"
                  value={typedAnswers[q.id] ?? ''}
                  onChangeText={(v) => setTypedAnswers((prev) => ({ ...prev, [q.id]: v }))}
                />
                <SmallButton label="Send" onPress={() => answerByTyping(q.id)} />
              </View>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.section}>Ingredients</Text>
      {recipe.ingredients.map((i) => (
        <View key={i.id} style={styles.item}>
          <View style={styles.itemRow}>
            <Text style={styles.qty}>{i.quantity ?? '—'}</Text>
            <Text style={styles.body}>{i.name}</Text>
          </View>
          {i.note && <Text style={styles.note}>{i.note}</Text>}
          <ProvenanceBadge provenance={i.provenance} />
        </View>
      ))}

      <Text style={styles.section}>Steps</Text>
      {recipe.steps.map((s, n) => (
        <View key={s.id} style={styles.item}>
          <Text style={styles.body}>
            {n + 1}. {s.text}
          </Text>
          {s.note && <Text style={styles.note}>{s.note}</Text>}
          <ProvenanceBadge provenance={s.provenance} />
        </View>
      ))}

      <View style={styles.toggleRow}>
        <Text style={styles.body}>Show original page</Text>
        <Switch value={showOriginal} onValueChange={setShowOriginal} />
      </View>
      {showOriginal &&
        (recipe.has_image ? (
          <Image
            source={{ uri: recipeImageUrl(recipe.id) }}
            style={styles.original}
            resizeMode="contain"
          />
        ) : (
          <Text style={styles.note}>No page image stored.</Text>
        ))}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.canvas },
  wrap: { padding: 16, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  title: { fontSize: t.title, fontWeight: '800', color: colors.ink, flexShrink: 1 },
  tags: { fontSize: 16, color: colors.muted },
  section: { fontSize: t.large, fontWeight: '800', color: colors.ink, marginTop: 8 },
  body: { fontSize: t.body, color: colors.ink },
  qty: {
    fontSize: t.body,
    fontWeight: '700',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
    minWidth: 90,
  },
  note: { fontSize: 16, color: colors.muted, fontStyle: 'italic' },
  item: {
    backgroundColor: colors.card,
    ...border,
    borderRadius: 12,
    padding: 12,
    gap: 6,
    ...keycap,
  },
  itemRow: { flexDirection: 'row', gap: 8 },
  questionBox: {
    backgroundColor: colors.butter,
    ...border,
    borderRadius: 12,
    padding: 12,
    gap: 10,
    ...keycap,
  },
  questionHeading: { fontSize: t.body, fontWeight: '800', color: colors.ink },
  question: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  input: {
    backgroundColor: colors.card,
    ...border,
    borderRadius: 8,
    padding: 10,
    fontSize: t.body,
    flex: 1,
    minWidth: 160,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  original: { width: '100%', height: 420, ...border, borderRadius: 12, backgroundColor: colors.card },
  error: { fontSize: t.body, color: '#B42318', fontWeight: '600' },
});
