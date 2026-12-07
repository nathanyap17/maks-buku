import { useCallback, useEffect, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';

import { clarify, copyRecipe, getRecipe, messageOf, recipeImage, removeDishPhoto, setDishPhoto, type Said } from './api';
import { Badge, ProvenanceBadge } from './badges';
import { DEMO } from './demo';
import { DishArt } from './DishArt';
import { Icon, type IconName } from './icons';
import { Appear, Bob, Pop, VoiceBars } from './motion';
import { Photo, PhotoSheet } from './photos';
import { usePushToTalk } from './recording';
import { play } from './sound';
import { pair, s, type TextKey } from './strings';
import { border, colors, cuisineColor, display, keycap, text as t } from './theme';
import type { Recipe } from './types';
import { Button, ErrorText, Field, IconButton, Press, Segmented } from './ui';

type View3 = 'ingredients' | 'steps' | 'original';

export function RecipeDetail({
  id, onBack, onEdit, onShare, onIdeas,
}: {
  id: string;
  onBack: () => void;
  onEdit: (recipe: Recipe) => void;
  onShare: (recipe: Recipe) => void;
  onIdeas: (recipe: Recipe) => void;
}) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<View3>('ingredients');
  const [page, setPage] = useState<ImageSourcePropType | null>(null);
  const [notice, setNotice] = useState('');
  const [choosing, setChoosing] = useState(false);

  const load = useCallback(() => {
    setError('');
    getRecipe(id).then(setRecipe).catch((e) => setError(messageOf(e)));
  }, [id]);
  useEffect(load, [load]);

  useEffect(() => {
    if (tab === 'original' && recipe?.has_image && !page) recipeImage(id).then(setPage).catch(() => {});
  }, [tab, recipe?.has_image, page, id]);

  if (!recipe) {
    return (
      <View style={styles.wait}>
        <IconButton icon="back" label={s.back} onPress={onBack} sound="back" />
        {error ? <ErrorText>{error}</ErrorText> : <Text style={styles.body}>{s.loading}</Text>}
      </View>
    );
  }

  async function keep() {
    try {
      const kept = await copyRecipe({ recipe_id: id });
      play('success');
      setNotice(s.saved);
      setRecipe(kept);
    } catch (e) {
      setError(messageOf(e));
    }
  }

  const old = !recipe.mine && !recipe.kitchen_id;
  const questions = recipe.mine || old ? recipe.questions.filter((q) => q.status === 'open') : [];

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={[styles.hero, !!recipe.photo && styles.heroTall, { backgroundColor: cuisineColor(recipe.tags) }]}>
        {recipe.photo ? <Photo of={{ recipe: id }} version={recipe.photo} style={styles.heroPhoto} label={recipe.title} instead={null} /> : null}
        <View style={styles.heroTop}>
          <IconButton icon="back" label={s.back} onPress={onBack} sound="back" />
          {!recipe.photo && (
            <Appear style={styles.heroDish}>
              <Bob>
                <DishArt dish={recipe.dish} size={168} steam />
              </Bob>
            </Appear>
          )}
          {recipe.mine ? <IconButton icon="camera" label={s.changePhoto} onPress={() => setChoosing(true)} sound="open" /> : <View style={{ width: 48 }} />}
        </View>
      </View>
      <PhotoSheet
        open={choosing}
        title={s.photoTitle}
        onClose={() => setChoosing(false)}
        onPicked={async (uri) => setRecipe(await setDishPhoto(id, uri))}
        onRemove={recipe.photo ? async () => setRecipe(await removeDishPhoto(id)) : undefined}
      />

      <View style={styles.sheet}>
        <Text style={styles.title}>{recipe.title}</Text>
        <View style={styles.tags}>
          {recipe.tags.map((tag, n) => (
            <Badge key={tag + n} label={n === 0 && tag in LABELLED ? s[tag as TextKey] : tag} color={colors.canvas} />
          ))}
          {(recipe.kitchen_name || recipe.from_name) !== '' && <Badge label={`${s.from}: ${recipe.kitchen_name || recipe.from_name}`} color={colors.lavender} />}
        </View>

        <View style={styles.actions}>
          {recipe.mine && <Action icon="edit" name="edit" color={colors.butter} onPress={() => onEdit(recipe)} />}
          {recipe.mine && <Action icon="share" name="share" color={colors.mint} onPress={() => onShare(recipe)} />}
          <Action icon="bulb" name="compare" color={colors.lavender} onPress={() => onIdeas(recipe)} />
        </View>
        {!recipe.mine && (
          <View style={styles.keep}>
            <Text style={styles.body}>{old ? s.oldHint : s.keepHint}</Text>
            <Button icon="book" label={s.keepInBook} onPress={keep} />
          </View>
        )}
        {notice ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text> : null}
        <ErrorText>{error}</ErrorText>

        {questions.length > 0 && <Questions recipe={recipe} questions={questions} onAnswered={setRecipe} />}

        <Segmented<View3>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'ingredients', label: s.ingredients },
            { value: 'steps', label: s.steps },
            ...(recipe.has_image ? [{ value: 'original' as const, label: s.original }] : []),
          ]}
        />

        {tab === 'ingredients' &&
          recipe.ingredients.map((i, n) => (
            <Appear key={i.id} delay={Math.min(n, 8) * 35}>
              <Pop on={i.provenance === 'voice_confirmed'} style={styles.line}>
                <View style={styles.lineTop}>
                  <Text style={styles.name}>{i.name}</Text>
                  <Text style={styles.qty}>{i.quantity ?? '?'}</Text>
                </View>
                {i.note && <Text style={styles.note}>{i.note}</Text>}
                {i.provenance !== 'handwritten' && <ProvenanceBadge provenance={i.provenance} />}
              </Pop>
            </Appear>
          ))}

        {tab === 'steps' &&
          recipe.steps.map((step, n) => (
            <Appear key={step.id} delay={Math.min(n, 8) * 35} style={styles.step}>
              <View style={styles.stepSide}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepDigit}>{n + 1}</Text>
                </View>
                {n < recipe.steps.length - 1 && <View style={styles.thread} />}
              </View>
              <Pop on={step.provenance === 'voice_confirmed'} style={styles.stepText}>
                <Text style={styles.name}>{step.text}</Text>
                {step.note && <Text style={styles.note}>{step.note}</Text>}
                {step.provenance !== 'handwritten' && <ProvenanceBadge provenance={step.provenance} />}
              </Pop>
            </Appear>
          ))}

        {tab === 'original' && (page ? <Image source={page} style={styles.original} resizeMode="contain" accessibilityLabel={s.original} /> : <Text style={styles.body}>{s.loading}</Text>)}

        {recipe.sources.length > 0 && (
          <View style={styles.sources}>
            <Text style={styles.note}>{s.inspiredBy}</Text>
            {recipe.sources.map((url) => (
              <Press key={url} flat role="link" onPress={() => Linking.openURL(url)} style={styles.source}>
                <Icon name="web" size={22} />
                <Text style={styles.link}>{hostOf(url)}</Text>
              </Press>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const LABELLED = { Chinese: 1, Malay: 1, Indian: 1, Nyonya: 1, Sabah: 1, Sarawak: 1, Other: 1 };
export const hostOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

function Action({ icon, name, color, onPress }: { icon: IconName; name: TextKey; color: string; onPress: () => void }) {
  const [en, zh] = pair(name);
  return (
    <Press onPress={onPress} sound="open" style={[styles.action, { backgroundColor: color }]}>
      <Icon name={icon} size={28} />
      <Text style={styles.actionLabel}>{en}{zh ? ` ${zh}` : ''}</Text>
    </Press>
  );
}

/** The app's questions about vague amounts, answered by voice or typing. */
function Questions({ recipe, questions, onAnswered }: { recipe: Recipe; questions: Recipe['questions']; onAnswered: (r: Recipe) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const { toggle, recording } = usePushToTalk();

  async function submit(id: string, said: Said) {
    setFailed(null);
    setSending(id);
    try {
      onAnswered(await clarify(recipe.id, id, said));
      play('success');
    } catch (e) {
      play('error');
      setFailed({ id, message: messageOf(e) }); // shown inside the question's own card, where Mum is looking
    } finally {
      setSending(null);
    }
  }

  async function voice(id: string) {
    if (DEMO) return submit(id, {});
    setFailed(null);
    setActive(id);
    try {
      const uri = await toggle();
      if (uri) await submit(id, { audioUri: uri });
    } catch (e) {
      setFailed({ id, message: messageOf(e) });
    }
  }

  return (
    <Appear style={styles.questions}>
      <Text style={styles.questionsTitle}>{s.quickCheck}</Text>
      {questions.map((q) => {
        const listening = recording && active === q.id;
        const text = (typed[q.id] ?? '').trim();
        return (
          <View key={q.id} style={{ gap: 10 }}>
            <Text style={styles.question}>{q.text}</Text>
            <Button
              icon="mic"
              sound={null}
              label={listening ? s.recording : sending === q.id ? s.sending : DEMO ? s.demoAnswer : s.answerVoice}
              color={listening ? colors.mint : colors.marigold}
              disabled={sending !== null || (recording && !listening)}
              onPress={() => voice(q.id)}
            />
            {(listening || sending === q.id) && <VoiceBars />}
            {failed?.id === q.id && <ErrorText>{failed.message}</ErrorText>}
            <View style={styles.row}>
              <Field style={{ flex: 1 }} placeholder={s.askPlaceholder} value={typed[q.id] ?? ''} onChangeText={(v) => setTyped((now) => ({ ...now, [q.id]: v }))} />
              <Button small label={s.send} color={colors.card} disabled={sending !== null || !text} onPress={() => submit(q.id, { text })} />
            </View>
          </View>
        );
      })}
    </Appear>
  );
}

const styles = StyleSheet.create({
  wait: { padding: 16, gap: 16, alignItems: 'flex-start' },
  body: { fontSize: t.body, color: colors.ink, lineHeight: 27 },
  hero: { height: 214, borderBottomWidth: 2, borderColor: colors.ink, padding: 16 },
  heroTall: { height: 300 },
  heroPhoto: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroDish: { marginTop: 18 },
  sheet: { ...border, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderBottomWidth: 0, marginHorizontal: -2, marginTop: -28, backgroundColor: colors.card, padding: 18, gap: 16, minHeight: 500 },
  title: { ...display, fontSize: t.title, lineHeight: 37 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', gap: 10 },
  action: { ...border, ...keycap, flex: 1, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center', gap: 2, marginBottom: 4 },
  actionLabel: { fontSize: t.small, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  keep: { backgroundColor: colors.lavenderPale, borderRadius: 18, padding: 14, gap: 12 },
  notice: { fontSize: t.body, fontWeight: '700', color: colors.ink, backgroundColor: colors.mint, borderRadius: 12, padding: 12 },
  line: { borderBottomWidth: 2, borderColor: colors.rule, paddingVertical: 10, gap: 6, marginTop: -8 },
  lineTop: { flexDirection: 'row', gap: 14, alignItems: 'baseline' },
  name: { fontSize: 19, color: colors.ink, lineHeight: 28, flex: 1 },
  qty: { fontSize: 20, fontWeight: '800', color: colors.pen, textAlign: 'right', maxWidth: '50%', fontVariant: ['tabular-nums'] },
  note: { fontSize: t.small, color: colors.muted, lineHeight: 23 },
  step: { flexDirection: 'row', gap: 14, marginBottom: -16 },
  stepSide: { alignItems: 'center', width: 42 },
  stepNumber: { ...border, width: 42, height: 42, borderRadius: 21, backgroundColor: colors.marigold, alignItems: 'center', justifyContent: 'center' },
  stepDigit: { ...display, fontSize: 21, lineHeight: 28 },
  thread: { flex: 1, width: 2, backgroundColor: colors.ink },
  stepText: { flex: 1, paddingTop: 7, paddingBottom: 26, gap: 6 },
  original: { ...border, width: '100%', height: 460, borderRadius: 16, backgroundColor: colors.canvas },
  sources: { gap: 4, marginTop: 12 },
  source: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 },
  link: { fontSize: t.body, fontWeight: '700', color: colors.ink, textDecorationLine: 'underline' },
  questions: { ...border, ...keycap, backgroundColor: colors.butter, borderRadius: 22, padding: 16, gap: 18, marginBottom: 4 },
  questionsTitle: { fontSize: t.body, fontWeight: '700', color: colors.muted, marginBottom: -10 },
  question: { ...display, fontSize: 23, lineHeight: 32 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
});
