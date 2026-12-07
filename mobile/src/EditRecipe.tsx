import { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { deleteRecipe, editRecipe, messageOf, removeDishPhoto, setDishPhoto } from './api';
import { DishArt } from './DishArt';
import { DISHES } from './dishes';
import { DishPicture, pickPhoto } from './photos';
import { play } from './sound';
import { s, stacked, type TextKey } from './strings';
import { border, colors, CUISINES, cuisineColor, display, text as t } from './theme';
import type { Recipe } from './types';
import { Button, Chip, Confirm, ErrorText, Field, IconButton, Press, Quiet, TopBar } from './ui';

interface Row {
  key: number;
  id: string;
  quantity: string;
  text: string;
  note: string;
  removed: boolean;
}

let nextKey = 1;
const row = (r: Partial<Row>): Row => ({ key: nextKey++, id: '', quantity: '', text: '', note: '', removed: false, ...r });

/** Change any part of the recipe. A removed line stays visible, crossed out, until it is saved. */
export function EditRecipe({ recipe, onDone, onDeleted }: { recipe: Recipe; onDone: () => void; onDeleted: () => void }) {
  const [title, setTitle] = useState(recipe.title);
  const [cuisine, setCuisine] = useState(recipe.tags[0] ?? 'Other');
  const [dish, setDish] = useState(recipe.dish);
  /** undefined: as it was. A uri: a new photo. null: back to the drawing. */
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const hasPhoto = photo === undefined ? !!recipe.photo : photo !== null;
  const [ingredients, setIngredients] = useState(() =>
    recipe.ingredients.map((i) => row({ id: i.id, quantity: i.quantity ?? '', text: i.name, note: i.note ?? '' })),
  );
  const [steps, setSteps] = useState(() => recipe.steps.map((x) => row({ id: x.id, text: x.text, note: x.note ?? '' })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState<'leave' | 'delete' | null>(null);

  const now = JSON.stringify([title, cuisine, dish, photo || (hasPhoto ? recipe.photo : ''), ingredients, steps]);
  const first = useRef(now);
  const dirty = now !== first.current;
  const leave = () => (dirty ? setAsking('leave') : onDone());

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      leave();
      return true;
    });
    return () => sub.remove();
  });

  async function save() {
    if (!title.trim()) return setError(s.needName);
    setSaving(true);
    setError('');
    const kept = (rows: Row[]) => rows.filter((r) => !r.removed && r.text.trim());
    const known = (CUISINES as readonly string[]).includes(recipe.tags[0]);
    try {
      // The picture goes first: if it fails, nothing else has changed.
      if (photo) await setDishPhoto(recipe.id, photo);
      else if (photo === null && recipe.photo) await removeDishPhoto(recipe.id);
      await editRecipe(recipe.id, {
        title: title.trim(),
        tags: [cuisine, ...(known ? recipe.tags.slice(1) : recipe.tags.filter((x) => x !== cuisine))],
        dish,
        ingredients: kept(ingredients).map((r) => ({ id: r.id, name: r.text.trim(), quantity: r.quantity.trim() || null, note: r.note.trim() || null })),
        steps: kept(steps).map((r) => ({ id: r.id, text: r.text.trim(), note: r.note.trim() || null })),
      });
      play('success');
      onDone();
    } catch (e) {
      play('error');
      setError(messageOf(e));
      setSaving(false);
    }
  }

  async function pick(from: 'camera' | 'library') {
    setError('');
    try {
      const uri = await pickPhoto(from);
      if (uri) setPhoto(uri);
    } catch (e) {
      setError(messageOf(e));
    }
  }

  async function remove() {
    setAsking(null);
    try {
      await deleteRecipe(recipe.id);
      onDeleted();
    } catch (e) {
      setError(messageOf(e));
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.top}>
        <TopBar title={s.editTitle} backLabel={s.back} onBack={leave} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Text style={styles.hint}>{s.editHint}</Text>

        <Text style={styles.label}>{s.dishName}</Text>
        <Field label={s.dishName} value={title} onChangeText={setTitle} maxLength={120} style={styles.titleField} />

        <Text style={styles.label}>{s.picture}</Text>
        <View style={styles.photoRow}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.photo} accessibilityLabel={s.yourPhoto} />
          ) : (
            <DishPicture recipe={{ id: recipe.id, dish, photo: hasPhoto ? recipe.photo : '' }} size={112} />
          )}
          <View style={{ flex: 1, gap: 8 }}>
            <Button small icon="camera" label={stacked('takePhoto')} onPress={() => pick('camera')} />
            <Button small icon="picture" label={stacked('choosePhoto')} color={colors.lavender} onPress={() => pick('library')} />
          </View>
        </View>
        <Text style={styles.hint}>{s.orDrawing}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.strip}>
          {Object.keys(DISHES).map((name) => (
            <Press
              key={name}
              flat
              sound="tick"
              label={name}
              selected={!hasPhoto && dish === name}
              onPress={() => {
                setDish(name);
                setPhoto(null);
              }}
              style={[styles.dish, !hasPhoto && dish === name && { backgroundColor: cuisineColor([cuisine]), borderColor: colors.ink }]}
            >
              <DishArt dish={name} size={62} />
            </Press>
          ))}
        </ScrollView>

        <Text style={styles.label}>{s.cuisine}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.strip}>
          {CUISINES.map((c) => (
            <Chip key={c} label={s[c as TextKey]} on={cuisine === c} color={cuisineColor([c])} onPress={() => setCuisine(c)} />
          ))}
        </ScrollView>

        <Text style={styles.section}>{s.ingredients}</Text>
        <Rows rows={ingredients} setRows={setIngredients} kind="ingredient" />
        <Button small icon="plus" label={s.addIngredient} color={colors.mint} onPress={() => setIngredients((r) => [...r, row({})])} />

        <Text style={styles.section}>{s.steps}</Text>
        <Rows rows={steps} setRows={setSteps} kind="step" />
        <Button small icon="plus" label={s.addStep} color={colors.mint} onPress={() => setSteps((r) => [...r, row({})])} />

        <View style={{ height: 12 }} />
        <Quiet icon="bin" label={s.deleteRecipe} color={colors.error} onPress={() => setAsking('delete')} />
      </ScrollView>
      <View style={styles.bottom}>
        <ErrorText>{error}</ErrorText>
        <Button icon="check" label={saving ? s.savingChanges : s.save} disabled={saving || !dirty} onPress={save} />
      </View>

      <Confirm open={asking === 'leave'} title={s.discardTitle} yes={s.discard} no={s.stay} onYes={onDone} onNo={() => setAsking(null)} />
      <Confirm open={asking === 'delete'} title={s.deleteTitle} yes={s.deleteRecipe} no={s.keep} onYes={remove} onNo={() => setAsking(null)} />
    </View>
  );
}

function Rows({ rows, setRows, kind }: { rows: Row[]; setRows: (f: (r: Row[]) => Row[]) => void; kind: 'ingredient' | 'step' }) {
  const change = (key: number, c: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...c } : r)));
  const move = (from: number, to: number) =>
    setRows((all) => {
      const out = [...all];
      out.splice(to, 0, ...out.splice(from, 1));
      return out;
    });
  return (
    <>
      {rows.map((r, n) =>
        r.removed ? (
          <View key={r.key} style={[styles.row, styles.gone]}>
            <Text style={styles.goneText} numberOfLines={1}>{[r.quantity, r.text].filter(Boolean).join(' ')}</Text>
            <Quiet icon="undo" label={s.putBack} onPress={() => change(r.key, { removed: false })} />
          </View>
        ) : (
          <View key={r.key} style={styles.row}>
            {kind === 'ingredient' ? (
              <View style={styles.pair}>
                <Field label={s.ingredient} placeholder={s.ingredient} value={r.text} maxLength={120} onChangeText={(text) => change(r.key, { text })} style={{ flex: 3, minWidth: 0 }} />
                <Field label={s.amount} placeholder={s.amount} value={r.quantity} maxLength={120} onChangeText={(quantity) => change(r.key, { quantity })} style={{ flex: 2, minWidth: 0 }} />
              </View>
            ) : (
              <Field multiline label={`${s.step} ${n + 1}`} placeholder={s.step} value={r.text} maxLength={600} onChangeText={(text) => change(r.key, { text })} style={styles.multi} />
            )}
            <Field label={s.note} placeholder={s.note} value={r.note} maxLength={600} onChangeText={(note) => change(r.key, { note })} style={styles.note} />
            <View style={styles.tools}>
              <IconButton size={44} icon="up" label={s.moveUp} sound="tick" disabled={n === 0} onPress={() => move(n, n - 1)} />
              <IconButton size={44} icon="down" label={s.moveDown} sound="tick" disabled={n === rows.length - 1} onPress={() => move(n, n + 1)} />
              <View style={{ flex: 1 }} />
              <Quiet
                icon="bin"
                label={s.remove}
                onPress={() => (r.id || r.text ? change(r.key, { removed: true }) : setRows((all) => all.filter((x) => x.key !== r.key)))}
              />
            </View>
          </View>
        ),
      )}
    </>
  );
}

const styles = StyleSheet.create({
  top: { padding: 16, paddingBottom: 8 },
  wrap: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  hint: { fontSize: t.small, color: colors.muted, lineHeight: 23 },
  label: { fontSize: t.body, fontWeight: '700', color: colors.ink, marginTop: 6, marginBottom: -4 },
  titleField: { ...display, fontSize: 23, minHeight: 58 },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  strip: { paddingHorizontal: 16, gap: 8 },
  photoRow: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  photo: { ...border, width: 112, height: 112, borderRadius: 56 },
  dish: { width: 78, height: 78, borderRadius: 39, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  section: { ...display, fontSize: 24, lineHeight: 32, marginTop: 14 },
  row: { ...border, borderRadius: 18, backgroundColor: colors.card, padding: 10, gap: 8 },
  gone: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent', borderStyle: 'dashed', borderColor: colors.muted },
  goneText: { flex: 1, fontSize: t.body, color: colors.muted, textDecorationLine: 'line-through', paddingLeft: 6 },
  pair: { flexDirection: 'row', gap: 8 },
  multi: { minHeight: 76, textAlignVertical: 'top' },
  note: { minHeight: 46, fontSize: t.small, borderColor: colors.rule },
  tools: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  bottom: { borderTopWidth: 2, borderColor: colors.ink, backgroundColor: colors.butter, padding: 14, gap: 8 },
});
