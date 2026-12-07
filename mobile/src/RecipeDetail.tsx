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
import { DEMO } from './demo';
import { Appear, Pop, VoiceBars } from './motion';
import { usePushToTalk } from './recording';
import { s } from './strings';
import { Button, SmallButton } from './ui';
import { border, colors, keycap, text as t } from './theme';
import type { Recipe } from './types';

export function RecipeDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState('');
  const [showOriginal, setShowOriginal] = useState(false);
  const [recordingQuestionId, setRecordingQuestionId] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [questionError, setQuestionError] = useState<{ id: string; message: string } | null>(null);
  const [typedAnswers, setTypedAnswers] = useState<Record<string, string>>({});
  const { begin, end } = usePushToTalk();

  useEffect(() => {
    getRecipe(id)
      .then(setRecipe)
      .catch((e) => setError(e instanceof Error ? e.message : s.errorLoad));
  }, [id]);

  /** Errors stay inside the question's own card, where Mum is looking. */
  function fail(questionId: string, e: unknown, fallback: string) {
    setQuestionError({ id: questionId, message: e instanceof Error ? e.message : fallback });
  }

  async function submit(questionId: string, answer: () => Promise<{ text?: string; audioUri?: string }>) {
    setQuestionError(null);
    setSendingId(questionId);
    try {
      setRecipe((await clarify(id, questionId, await answer())).recipe);
    } catch (e) {
      fail(questionId, e, s.errorSend);
    } finally {
      setSendingId(null);
    }
  }

  async function startVoiceAnswer(questionId: string) {
    setQuestionError(null);
    if (DEMO) return submit(questionId, async () => ({}));
    try {
      await begin();
      setRecordingQuestionId(questionId);
    } catch (e) {
      setRecordingQuestionId(null);
      fail(questionId, e, s.errorRecord);
    }
  }

  async function finishVoiceAnswer(questionId: string) {
    setRecordingQuestionId(null);
    await submit(questionId, async () => ({ audioUri: await end() }));
  }

  async function answerByTyping(questionId: string) {
    const typedAnswer = (typedAnswers[questionId] ?? '').trim();
    if (typedAnswer) await submit(questionId, async () => ({ text: typedAnswer }));
  }

  if (error && !recipe) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.error}>{error}</Text>
        <Button label={s.back} onPress={onBack} color={colors.lavender} />
      </View>
    );
  }
  if (!recipe) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.body}>{s.loading}</Text>
      </View>
    );
  }

  const openQuestions = recipe.questions.filter((q) => q.status === 'open');

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Button label={s.back} onPress={onBack} color={colors.lavender} small />
      <View style={styles.titleRow}>
        <Text style={styles.title}>{recipe.title}</Text>
        <StatusBadge status={recipe.status} />
      </View>
      {recipe.tags.length > 0 && <Text style={styles.tags}>{recipe.tags.join(' · ')}</Text>}

      {openQuestions.length > 0 && (
        <Appear style={styles.questionBox}>
          <Text style={styles.questionHeading}>{s.quickCheck}</Text>
          {openQuestions.map((q) => (
            <View key={q.id} style={styles.question}>
              <Text style={styles.questionText}>{q.text}</Text>
              <SmallButton
                label={recordingQuestionId === q.id ? s.recording : sendingId === q.id ? s.sending : DEMO ? s.demoAnswer : s.answerVoice}
                disabled={sendingId !== null || (recordingQuestionId !== null && recordingQuestionId !== q.id)}
                onPress={() =>
                  recordingQuestionId === q.id
                    ? finishVoiceAnswer(q.id)
                    : startVoiceAnswer(q.id)
                }
              />
              {(recordingQuestionId === q.id || sendingId === q.id) && <VoiceBars />}
              {questionError?.id === q.id && <Text style={styles.error}>{questionError.message}</Text>}
              <View style={styles.row}>
                <TextInput
                  style={styles.input}
                  placeholder={s.answerPlaceholder}
                  placeholderTextColor={colors.muted}
                  value={typedAnswers[q.id] ?? ''}
                  onChangeText={(v) => setTypedAnswers((prev) => ({ ...prev, [q.id]: v }))}
                />
                <SmallButton label={s.send} disabled={sendingId !== null} onPress={() => answerByTyping(q.id)} />
              </View>
            </View>
          ))}
        </Appear>
      )}

      <Text style={styles.section}>{s.ingredients}</Text>
      {recipe.ingredients.map((i) => (
        <Pop key={i.id} on={i.provenance === 'voice_confirmed'} style={[styles.item, i.provenance === 'voice_confirmed' && styles.confirmed]}>
          <View style={styles.itemRow}>
            <Text style={styles.qty}>{i.quantity ?? '—'}</Text>
            <Text style={styles.body}>{i.name}</Text>
          </View>
          {i.note && <Text style={styles.note}>{i.note}</Text>}
          <ProvenanceBadge provenance={i.provenance} />
        </Pop>
      ))}

      <Text style={styles.section}>{s.steps}</Text>
      {recipe.steps.map((step, n) => (
        <Pop key={step.id} on={step.provenance === 'voice_confirmed'} style={[styles.item, step.provenance === 'voice_confirmed' && styles.confirmed]}>
          <Text style={styles.body}>
            {n + 1}. {step.text}
          </Text>
          {step.note && <Text style={styles.note}>{step.note}</Text>}
          <ProvenanceBadge provenance={step.provenance} />
        </Pop>
      ))}

      <View style={styles.toggleRow}>
        <Text style={styles.body}>{s.showOriginal}</Text>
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
          <Text style={styles.note}>{s.noImage}</Text>
        ))}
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
  note: { fontSize: 16, color: colors.muted },
  item: {
    backgroundColor: colors.card,
    ...border,
    borderRadius: 12,
    padding: 12,
    gap: 6,
    ...keycap,
  },
  confirmed: { backgroundColor: '#E6FAEF' },
  itemRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  questionBox: {
    backgroundColor: colors.butter,
    ...border,
    borderRadius: 12,
    padding: 12,
    gap: 10,
    ...keycap,
  },
  questionHeading: { fontSize: t.body, fontWeight: '800', color: colors.muted },
  questionText: { fontSize: t.large, fontWeight: '700', color: colors.ink },
  question: { gap: 8 },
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
