import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Badge } from './badges';
import { DishArt } from './DishArt';
import { Icon } from './icons';
import { Appear, Bob } from './motion';
import { Avatar, DishPicture } from './photos';
import { counts, pair, s, stacked, type TextKey } from './strings';
import { border, colors, CUISINES, cuisineColor, display, keycap, TAB_SPACE, text as t } from './theme';
import type { Recipe } from './types';
import { Button, Chip, Field, IconButton, Press } from './ui';
import { useKitchen } from './useKitchen';
import { useRecipes } from './useRecipes';

const openQuestions = (r: Recipe) => r.questions.filter((q) => q.status === 'open').length;

/** Home: today's suggestion on a notebook page, then the whole book with search and cuisines. */
export function Book({ onOpen, onSettings, onScan }: { onOpen: (id: string) => void; onSettings: () => void; onScan: () => void }) {
  const { recipes, offline, refresh } = useRecipes();
  const { kitchen } = useKitchen();
  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [pick, setPick] = useState(() => new Date().getDate());
  const [pulling, setPulling] = useState(false);

  const all = recipes ?? [];
  const own = all.filter((r) => r.mine);
  const pool = own.length ? own : all;
  const today = pool.length ? pool[pick % pool.length] : null;
  const present = CUISINES.filter((c) => all.some((r) => r.tags[0] === c));

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return (recipes ?? []).filter((r) => {
      if (cuisine && r.tags[0] !== cuisine) return false;
      const hay = [r.title, ...r.tags, ...r.ingredients.map((i) => i.name)].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [recipes, query, cuisine]);

  const hour = new Date().getHours();
  const [hi, hiZh] = pair(hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening');

  return (
    <ScrollView
      contentContainerStyle={styles.wrap}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={async () => {
            setPulling(true);
            await refresh();
            setPulling(false);
          }}
        />
      }
    >
      <View style={styles.header}>
        <Press flat sound="open" label={s.profilePicture} onPress={onSettings}>
          <Avatar kitchen={kitchen} size={64} />
        </Press>
        <View style={{ flex: 1 }}>
          <Text style={styles.hi}>{hi}</Text>
          {hiZh ? <Text style={styles.hiZh}>{hiZh}</Text> : null}
        </View>
        <IconButton icon="gear" label={s.settings} onPress={onSettings} sound="open" />
      </View>

      {today && (
        <View style={styles.heroWrap}>
          <Press sound="open" onPress={() => onOpen(today.id)} style={styles.page}>
            <View style={styles.margin} />
            {[0, 1, 2, 3].map((n) => (
              <View key={n} style={[styles.rule, { top: 44 + n * 36 }]} />
            ))}
            <View style={styles.pageText}>
              <Text style={styles.cookThis}>{stacked('cookThis')}</Text>
              <Text style={styles.heroTitle} numberOfLines={3}>{today.title}</Text>
              <Text style={styles.meta}>{counts.page(today.ingredients.length, today.steps.length)}</Text>
            </View>
          </Press>
          <View style={styles.heroDish} pointerEvents="none">
            <Appear key={today.id}>
              <Bob>
                <DishPicture recipe={today} size={132} steam />
              </Bob>
            </Appear>
          </View>
          {pool.length > 1 && (
            <View style={styles.shuffle}>
              <IconButton icon="shuffle" size={44} label={s.another} sound="tab" color={colors.marigold} onPress={() => setPick((n) => n + 1)} />
            </View>
          )}
        </View>
      )}

      {offline && <Text style={styles.offline}>{s.offline}</Text>}

      {recipes && all.length === 0 && (
        <Appear style={styles.empty}>
          <DishArt dish="claypot" size={120} steam />
          <Text style={styles.emptyText}>{s.emptyBook}</Text>
          <Button icon="camera" label={s.scanFirst} onPress={onScan} />
        </Appear>
      )}

      {all.length > 0 && (
        <>
          <View>
            <View style={styles.searchIcon} pointerEvents="none">
              <Icon name="search" size={24} color={colors.muted} />
            </View>
            <Field value={query} onChangeText={setQuery} placeholder={s.search} style={styles.search} returnKeyType="search" />
          </View>
          {present.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chips}>
              <Chip label={s.all} on={!cuisine} onPress={() => setCuisine(null)} color={colors.butter} />
              {present.map((c) => (
                <Chip key={c} label={s[c as TextKey]} on={cuisine === c} color={cuisineColor([c])} onPress={() => setCuisine(cuisine === c ? null : c)} />
              ))}
            </ScrollView>
          )}
          <RecipeGrid recipes={shown} onOpen={onOpen} />
          {shown.length === 0 && <Text style={styles.emptyText}>{s.noMatch}</Text>}
        </>
      )}
    </ScrollView>
  );
}

/** Two columns of dishes that stand up out of their coloured tiles. */
export function RecipeGrid({ recipes, onOpen }: { recipes: Recipe[]; onOpen: (id: string) => void }) {
  const { width } = useWindowDimensions();
  const tile = (Math.min(width, 520) - 32 - 14) / 2;
  return (
    <View style={styles.grid}>
      {recipes.map((r, n) => (
        <Appear key={r.id} delay={Math.min(n, 7) * 60} style={{ width: tile }}>
          <Press sound="open" onPress={() => onOpen(r.id)} style={styles.tile}>
            <View style={[styles.tileTop, { backgroundColor: cuisineColor(r.tags) }]}>
              <View style={styles.tileDish}>
                <DishPicture recipe={r} size={104} />
              </View>
            </View>
            <View style={styles.tileText}>
              <Text style={styles.tileTitle} numberOfLines={3}>{r.title}</Text>
              {r.kitchen_name ? <Text style={styles.meta} numberOfLines={1}>{r.kitchen_name}</Text> : null}
              {r.mine && openQuestions(r) > 0 && <Badge label={s.needsCheck} color={colors.butter} />}
            </View>
          </Press>
        </Appear>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 16, paddingBottom: TAB_SPACE },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hi: { ...display, fontSize: 30, lineHeight: 38 },
  hiZh: { fontSize: t.body, fontWeight: '700', color: colors.muted },
  heroWrap: { marginTop: 26 },
  page: { ...border, ...keycap, backgroundColor: colors.card, borderRadius: 20, minHeight: 190, overflow: 'hidden', marginBottom: 4 },
  margin: { position: 'absolute', left: 30, top: 0, bottom: 0, width: 2, backgroundColor: colors.marginRed },
  rule: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: colors.rule },
  pageText: { paddingLeft: 46, paddingRight: 138, paddingVertical: 16, gap: 4, flex: 1, justifyContent: 'center' },
  cookThis: { fontSize: t.small, fontWeight: '700', color: colors.pen },
  heroTitle: { ...display, fontSize: 27, lineHeight: 34 },
  meta: { fontSize: t.small, color: colors.muted },
  heroDish: { position: 'absolute', right: 8, top: -22 },
  shuffle: { position: 'absolute', right: 14, bottom: 14 },
  offline: { fontSize: t.small, fontWeight: '700', color: colors.ink, backgroundColor: colors.butter, padding: 12, borderRadius: 12 },
  empty: { alignItems: 'center', gap: 16, paddingVertical: 32 },
  emptyText: { fontSize: t.body, color: colors.ink, textAlign: 'center', lineHeight: 27 },
  search: { paddingLeft: 48, borderRadius: 25 },
  searchIcon: { position: 'absolute', left: 14, top: 13, zIndex: 1 },
  chipScroll: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 34, marginTop: 22 },
  tile: { ...border, ...keycap, borderRadius: 20, backgroundColor: colors.card, marginBottom: 4 },
  tileTop: { height: 84, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomWidth: 2, borderColor: colors.ink, alignItems: 'center' },
  tileDish: { position: 'absolute', bottom: 4 },
  tileText: { padding: 12, gap: 6, minHeight: 84 },
  tileTitle: { ...display, fontSize: 19, lineHeight: 25 },
});
