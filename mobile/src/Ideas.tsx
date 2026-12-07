import { useEffect, useState } from 'react';
import { BackHandler, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { adapt, messageOf, saveVersion, scout, type Said } from './api';
import { Badge } from './badges';
import { DEMO } from './demo';
import { DishArt } from './DishArt';
import { Icon } from './icons';
import { Appear, Bob, VoiceBars } from './motion';
import { usePushToTalk } from './recording';
import { DishPicture } from './photos';
import { play } from './sound';
import { counts, s, type TextKey } from './strings';
import { border, colors, cuisineColor, display, keycap, TAB_SPACE, text as t } from './theme';
import type { Recipe, ScoutReport } from './types';
import { Button, Chip, ErrorText, Field, Press, Quiet, TopBar } from './ui';
import { useRecipes } from './useRecipes';

const WISHES: TextKey[] = ['wishLight', 'wishTender', 'wishSpicy', 'wishFast', 'wishFestive'];
const WAIT = ['scout1', 'scout2', 'scout3'] as const;

/**
 * Scout: search recipe websites for a dish, compare with the family's version,
 * pick changes, preview the result, and save it beside the original.
 */
export function Ideas({ start, onOpen, onBack }: { start?: Recipe; onOpen: (id: string) => void; onBack?: () => void }) {
  const { recipes } = useRecipes();
  const [chosen, setChosen] = useState<Recipe | null>(start ?? null);
  const [other, setOther] = useState(false);
  const [dish, setDish] = useState('');
  const [wishes, setWishes] = useState<TextKey[]>([]);
  const [wish, setWish] = useState('');
  const [stage, setStage] = useState(-1);
  const [report, setReport] = useState<ScoutReport | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [draft, setDraft] = useState<Recipe | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [micError, setMicError] = useState('');
  const { toggle, recording } = usePushToTalk();

  const pool = start ? [start] : [...(recipes ?? [])].sort((a, b) => Number(b.mine) - Number(a.mine));
  const useOther = other || (!start && recipes !== null && pool.length === 0);
  const current = useOther ? null : (chosen ?? pool[0] ?? null);
  const ready = useOther ? dish.trim() !== '' : current !== null;
  const searching = stage >= 0;

  // Progress lines are cosmetic: one request does search, check and compare.
  useEffect(() => {
    if (!searching) return;
    const timer = setInterval(() => setStage((n) => Math.min(n + 1, WAIT.length - 1)), DEMO ? 900 : 8000);
    return () => clearInterval(timer);
  }, [searching]);

  // Android's back button steps back through the results before leaving.
  useEffect(() => {
    if (!report) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (draft) setDraft(null);
      else setReport(null);
      return true;
    });
    return () => sub.remove();
  }, [report, draft]);

  async function search(audioUri?: string) {
    setError('');
    setStage(0);
    const text = [...wishes.map((w) => s[w]), wish.trim()].filter(Boolean).join(', ');
    const said: Said = audioUri ? { audioUri } : { text };
    try {
      const found = await scout(current ? { recipeId: current.id } : { dish: dish.trim() }, said);
      setChosen(current);
      setReport(found);
      setPicked([]);
      play('success');
    } catch (e) {
      play('error');
      setError(messageOf(e));
    } finally {
      setStage(-1);
    }
  }

  async function speak() {
    setMicError('');
    try {
      const uri = await toggle();
      if (uri) await search(uri);
    } catch (e) {
      setMicError(messageOf(e));
    }
  }

  async function run(job: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await job();
      play('success');
    } catch (e) {
      play('error');
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  const preview = () => run(async () => setDraft(await adapt(chosen!.id, picked)));

  const save = () =>
    run(async () => {
      const { title, tags, dish: art, ingredients, steps } = draft!;
      const sources = report!.versions.filter((v) => v.differences.some((d) => picked.includes(d.change))).map((v) => v.url);
      const saved = await saveVersion(chosen!.id, { title, tags, dish: art, ingredients, steps }, sources);
      setDraft(null);
      setReport(null);
      onOpen(saved.id);
    });

  const bottom = onBack ? 40 : TAB_SPACE;

  if (draft && chosen) {
    return (
      <ScrollView key="draft" contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]}>
        <TopBar title={s.adaptTitle} backLabel={s.back} onBack={() => setDraft(null)} />
        <Text style={styles.body}>{s.adaptHint}</Text>
        <Appear style={[styles.after, { backgroundColor: cuisineColor(draft.tags) }]}>
          <DishPicture recipe={draft} size={92} steam />
          <Text style={[styles.versionTitle, { flex: 1 }]}>{draft.title}</Text>
        </Appear>
        <DiffList title={s.ingredients} before={ingredientLines(chosen)} after={ingredientLines(draft)} />
        <DiffList title={s.steps} before={stepLines(chosen)} after={stepLines(draft)} />
        <ErrorText>{error}</ErrorText>
        <Button icon="book" sound={null} label={busy ? s.savingChanges : s.saveVersion} disabled={busy} onPress={save} />
      </ScrollView>
    );
  }

  if (report) {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView key="report" contentContainerStyle={[styles.wrap, { paddingBottom: bottom + (picked.length ? 130 : 0) }]}>
          <TopBar title={report.dish} backLabel={s.back} onBack={() => setReport(null)} />
          {DEMO && <Text style={styles.small}>{s.demoScout}</Text>}
          {report.summary !== '' && (
            <Appear style={styles.summary}>
              <Text style={styles.summaryText}>{report.summary}</Text>
            </Appear>
          )}
          {report.versions.map((v, n) => (
            <Appear key={v.url} delay={120 + n * 120} style={styles.version}>
              <View style={[styles.versionTop, { backgroundColor: [colors.marigold, colors.mint, colors.lavender][n % 3] }]}>
                <Icon name="web" size={24} />
                <Text style={styles.site} numberOfLines={1}>{v.site}</Text>
              </View>
              <View style={styles.versionBody}>
                <Text style={styles.versionTitle}>{v.title}</Text>
                <Text style={styles.body}>{v.style}</Text>
                {v.differences.length === 0 && v.facts.map((f) => <Text key={f} style={styles.fact}>{f}</Text>)}
                {v.differences.map((d) => {
                  const on = picked.includes(d.change);
                  return (
                    <View key={d.change} style={[styles.diff, on && { backgroundColor: colors.mintPale, borderColor: colors.ink }]}>
                      <Text style={styles.topic}>{d.topic}</Text>
                      <View style={styles.sides}>
                        <View style={styles.side}>
                          <Text style={styles.sideLabel}>{s.yours}</Text>
                          <Text style={[styles.sideText, !d.mine && { color: colors.muted }]}>{d.mine || s.notWritten}</Text>
                        </View>
                        <View style={[styles.side, { backgroundColor: colors.lavenderPale }]}>
                          <Text style={styles.sideLabel}>{s.theirs}</Text>
                          <Text style={styles.sideText}>{d.theirs}</Text>
                        </View>
                      </View>
                      <Text style={styles.small}>{d.effect}</Text>
                      <Press
                        role="checkbox"
                        sound="tick"
                        flat
                        selected={on}
                        label={`${s.tryThis}: ${d.change}`}
                        onPress={() => setPicked((now) => (on ? now.filter((c) => c !== d.change) : [...now, d.change].slice(-8)))}
                        style={[styles.pick, on && { backgroundColor: colors.mint }]}
                      >
                        <Icon name={on ? 'check' : 'plus'} size={22} />
                        <Text style={styles.pickLabel}>{on ? s.chosen : s.tryThis}</Text>
                      </Press>
                    </View>
                  );
                })}
                <Quiet icon="web" label={s.openSite} onPress={() => Linking.openURL(v.url)} />
              </View>
            </Appear>
          ))}
          <Text style={styles.small}>{s.aiNote}</Text>
          <Button icon="search" label={s.newSearch} color={colors.card} onPress={() => setReport(null)} />
        </ScrollView>
        {picked.length > 0 && (
          <Appear style={[styles.tray, { bottom: onBack ? 14 : TAB_SPACE }]}>
            <ErrorText>{error}</ErrorText>
            <Text style={styles.trayText}>{busy ? s.adapting : counts.tryChanges(picked.length)}</Text>
            <Button small icon="bulb" label={s.seeDifference} disabled={busy} onPress={preview} />
          </Appear>
        )}
      </View>
    );
  }

  if (searching) {
    return (
      <View style={styles.waiting} accessibilityLiveRegion="polite">
        <Bob>
          {current ? <DishPicture recipe={current} size={180} steam /> : <DishArt dish="claypot" size={180} steam />}
        </Bob>
        <Text style={styles.waitingText}>{s[WAIT[stage]]}</Text>
        <VoiceBars />
        {!DEMO && <Text style={[styles.small, { textAlign: 'center' }]}>{s.scoutWait}</Text>}
      </View>
    );
  }

  return (
    <ScrollView key="form" contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} keyboardShouldPersistTaps="handled">
      {onBack ? <TopBar title={s.scoutTitle} backLabel={s.back} onBack={onBack} /> : <Text style={styles.title}>{s.scoutTitle}</Text>}
      <ErrorText>{error}</ErrorText>
      <Text style={styles.body}>{DEMO ? s.demoScout : s.scoutHint}</Text>

      <Text style={styles.label}>{s.yourDish}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.strip}>
        {pool.map((r) => {
          const on = current?.id === r.id;
          return (
            <Press
              key={r.id}
              sound="tick"
              selected={on}
              onPress={() => {
                setOther(false);
                setChosen(r);
              }}
              style={[styles.dish, on && { backgroundColor: cuisineColor(r.tags), ...keycap }]}
            >
              <DishPicture recipe={r} size={72} />
              <Text style={styles.dishName} numberOfLines={2}>{r.title}</Text>
            </Press>
          );
        })}
        {!DEMO && !start && (
          <Press sound="tick" selected={useOther} onPress={() => setOther(true)} style={[styles.dish, useOther && { backgroundColor: colors.butter, ...keycap }]}>
            <View style={styles.otherIcon}>
              <Icon name="search" size={40} />
            </View>
            <Text style={styles.dishName} numberOfLines={2}>{s.otherDish}</Text>
          </Press>
        )}
      </ScrollView>
      {useOther && !DEMO && <Field placeholder={s.otherDishPlaceholder} value={dish} onChangeText={setDish} maxLength={120} />}

      {!DEMO && (
        <>
          <Text style={styles.label}>{s.wish}</Text>
          <View style={styles.wishes}>
            {WISHES.map((w) => (
              <Chip key={w} label={s[w]} on={wishes.includes(w)} color={colors.mint} onPress={() => setWishes((now) => (now.includes(w) ? now.filter((x) => x !== w) : [...now, w]))} />
            ))}
          </View>
          <Field placeholder={s.wishPlaceholder} value={wish} onChangeText={setWish} maxLength={150} />
        </>
      )}
      <Button icon="search" label={s.scoutGo} disabled={!ready || recording} onPress={() => search()} />
      {!DEMO && <Button icon="mic" sound={null} label={recording ? s.recording : s.scoutSay} color={recording ? colors.mint : colors.lavender} onPress={speak} />}
      {recording && <VoiceBars />}
      <ErrorText>{micError}</ErrorText>
      {!DEMO && <Text style={styles.small}>{s.scoutPrivacy}</Text>}
    </ScrollView>
  );
}

type Line = { id: string; text: string };
const ingredientLines = (r: Recipe): Line[] => r.ingredients.map((i) => ({ id: i.id, text: [i.name, i.quantity].filter(Boolean).join(': ') }));
const stepLines = (r: Recipe): Line[] => r.steps.map((x) => ({ id: x.id, text: x.text }));

/** Before and after, worked out from the two recipes rather than by the AI. */
function DiffList({ title, before, after }: { title: string; before: Line[]; after: Line[] }) {
  const old = new Map(before.map((l) => [l.id, l.text]));
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>{title}</Text>
      {after.map((l, n) => {
        const was = old.get(l.id);
        const same = was === l.text;
        return (
          <Appear key={l.id} delay={n * 60} style={[styles.lineBox, !same && { backgroundColor: was ? colors.butter : colors.mint }]}>
            {!same && <Badge label={was ? s.changed : s.added} color={colors.card} />}
            {was && !same && <Text style={styles.was}>{was}</Text>}
            <Text style={[styles.body, !same && { fontWeight: '700' }]}>{l.text}</Text>
          </Appear>
        );
      })}
      {before
        .filter((l) => !after.some((a) => a.id === l.id))
        .map((l) => (
          <View key={l.id} style={[styles.lineBox, { backgroundColor: '#FBE3E1' }]}>
            <Badge label={s.removed} color={colors.card} />
            <Text style={styles.was}>{l.text}</Text>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 16 },
  title: { ...display, fontSize: t.title, lineHeight: 36 },
  body: { fontSize: t.body, color: colors.ink, lineHeight: 27 },
  small: { fontSize: t.small, color: colors.muted, lineHeight: 23 },
  label: { ...display, fontSize: t.large, lineHeight: 30, marginBottom: -4 },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  strip: { paddingHorizontal: 16, gap: 10, paddingBottom: 6 },
  dish: { ...border, width: 124, borderRadius: 18, backgroundColor: colors.card, padding: 10, alignItems: 'center', gap: 6 },
  dishName: { fontSize: t.small, fontWeight: '700', color: colors.ink, textAlign: 'center', lineHeight: 21, minHeight: 42 },
  otherIcon: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  wishes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  waiting: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24, paddingBottom: TAB_SPACE },
  waitingText: { ...display, fontSize: 24, lineHeight: 32, textAlign: 'center' },
  summary: { ...border, backgroundColor: colors.butter, borderRadius: 22, borderTopLeftRadius: 4, padding: 16 },
  summaryText: { fontSize: 20, lineHeight: 30, fontWeight: '700', color: colors.ink },
  version: { ...border, ...keycap, borderRadius: 22, backgroundColor: colors.card, overflow: 'hidden', marginBottom: 4 },
  versionTop: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 2, borderColor: colors.ink },
  site: { fontSize: t.small, fontWeight: '700', color: colors.ink, flex: 1 },
  versionBody: { padding: 16, gap: 12 },
  versionTitle: { ...display, fontSize: 23, lineHeight: 30 },
  fact: { fontSize: t.body, color: colors.ink, lineHeight: 26, borderTopWidth: 2, borderColor: colors.rule, paddingTop: 8 },
  diff: { borderWidth: 2, borderColor: colors.rule, borderRadius: 16, padding: 12, gap: 10 },
  topic: { fontSize: t.body, fontWeight: '800', color: colors.ink },
  sides: { flexDirection: 'row', gap: 8 },
  side: { flex: 1, backgroundColor: colors.canvas, borderRadius: 12, padding: 10, gap: 2 },
  sideLabel: { fontSize: 15, color: colors.muted, fontWeight: '700' },
  sideText: { fontSize: t.small, color: colors.ink, lineHeight: 23 },
  pick: { ...border, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 14, minHeight: 48, backgroundColor: colors.card },
  pickLabel: { fontSize: t.body, fontWeight: '700', color: colors.ink },
  tray: { ...border, ...keycap, position: 'absolute', left: 12, right: 12, backgroundColor: colors.butter, borderRadius: 22, padding: 12, gap: 8 },
  trayText: { fontSize: t.body, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  after: { ...border, flexDirection: 'row', gap: 14, alignItems: 'center', borderRadius: 22, padding: 14, paddingTop: 24 },
  lineBox: { borderRadius: 14, padding: 12, gap: 6, backgroundColor: colors.card },
  was: { fontSize: t.body, color: colors.muted, textDecorationLine: 'line-through', lineHeight: 26 },
});
