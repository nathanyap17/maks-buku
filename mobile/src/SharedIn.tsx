import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { copyRecipe, getShared, messageOf } from './api';
import { DishArt } from './DishArt';
import { Appear, Bob } from './motion';
import { Photo } from './photos';
import { play } from './sound';
import { s } from './strings';
import { border, colors, cuisineColor, display, text as t } from './theme';
import type { SharedRecipe } from './types';
import { Button, ErrorText, TopBar } from './ui';

/** Opened from a shared link: look first, then save to your own book. */
export function SharedIn({ shareId, onBack, onSaved }: { shareId: string; onBack: () => void; onSaved: (id: string) => void }) {
  const [recipe, setRecipe] = useState<SharedRecipe | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    getShared(shareId).then(setRecipe).catch((e) => setError(messageOf(e)));
  }, [shareId]);

  async function save() {
    setBusy(true);
    try {
      const saved = await copyRecipe({ share_id: shareId });
      play('success');
      onSaved(saved.id);
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <TopBar title={s.sharedWithYou} backLabel={s.back} onBack={onBack} />
      <ErrorText>{error}</ErrorText>
      {recipe && (
        <>
          <Appear style={styles.card}>
            <View style={[styles.top, { backgroundColor: cuisineColor(recipe.tags) }]}>
              <Bob>
                {recipe.photo ? (
                  <Photo of={{ shared: shareId }} version={recipe.photo} style={styles.photo} instead={<DishArt dish={recipe.dish} size={150} />} />
                ) : (
                  <DishArt dish={recipe.dish} size={150} steam />
                )}
              </Bob>
            </View>
            <View style={styles.text}>
              <Text style={styles.title}>{recipe.title}</Text>
              {recipe.kitchen_name !== '' && <Text style={styles.small}>{s.from}: {recipe.kitchen_name}</Text>}
              {recipe.message !== '' && <Text style={styles.message}>{recipe.message}</Text>}
              <Text style={styles.heading}>{s.ingredients}</Text>
              {recipe.ingredients.map((i) => (
                <Text key={i.id} style={styles.body}>{[i.name, i.quantity].filter(Boolean).join(': ')}</Text>
              ))}
              <Text style={styles.heading}>{s.steps}</Text>
              {recipe.steps.map((x, n) => (
                <Text key={x.id} style={styles.body}>{n + 1}. {x.text}</Text>
              ))}
            </View>
          </Appear>
          <Button icon="book" label={s.keepInBook} disabled={busy} onPress={save} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 16, paddingBottom: 48 },
  card: { ...border, borderRadius: 24, backgroundColor: colors.card, overflow: 'hidden' },
  top: { alignItems: 'center', padding: 16, paddingTop: 40, borderBottomWidth: 2, borderColor: colors.ink },
  photo: { ...border, width: 170, height: 170, borderRadius: 85 },
  text: { padding: 18, gap: 8 },
  title: { ...display, fontSize: t.title, lineHeight: 36 },
  heading: { ...display, fontSize: t.large, lineHeight: 30, marginTop: 8 },
  body: { fontSize: t.body, color: colors.ink, lineHeight: 27 },
  small: { fontSize: t.small, color: colors.muted },
  message: { fontSize: 20, lineHeight: 29, fontWeight: '700', color: colors.ink, backgroundColor: colors.butter, borderRadius: 14, padding: 12 },
});
