import { useEffect, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { addFriend, getKitchen, inviteUrl, messageOf, removeFriend } from './api';
import { RecipeGrid } from './Book';
import { DEMO } from './demo';
import { DishArt } from './DishArt';
import { Appear, Bob } from './motion';
import { play } from './sound';
import { inviteMessage, s } from './strings';
import { border, colors, display, keycap, TAB_SPACE, text as t } from './theme';
import type { Kitchen } from './types';
import { Button, Confirm, ErrorText, Field, Quiet } from './ui';
import { useRecipes } from './useRecipes';

/** Invite people by code, and browse the books of those who joined. */
export function Friends({ invited, onOpen, onSettings }: { invited: string; onOpen: (id: string) => void; onSettings: () => void }) {
  const { recipes, refresh } = useRecipes();
  const [kitchen, setKitchen] = useState<Kitchen | null>(null);
  const [code, setCode] = useState(invited);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    getKitchen().then(setKitchen).catch((e) => setError(messageOf(e)));
  }, []);

  async function invite() {
    if (!kitchen) return;
    play('send');
    const url = inviteUrl(kitchen.code);
    if (DEMO) return setNotice(s.demoShare);
    if (Platform.OS === 'web') return setNotice(url);
    await Share.share({ message: inviteMessage(kitchen.code, url) }).catch(() => {});
  }

  async function run(job: () => Promise<Kitchen>, done: string) {
    setError('');
    setNotice('');
    try {
      setKitchen(await job());
      setNotice(done);
      play('success');
      refresh();
      return true;
    } catch (e) {
      play('error');
      setError(messageOf(e));
      return false;
    }
  }

  const friends = kitchen?.friends ?? [];
  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{s.friendsTitle}</Text>

      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.onMint}>{s.yourKitchen}</Text>
            <Text style={styles.name}>{kitchen?.name ?? '…'}</Text>
          </View>
          <Bob>
            <DishArt dish="tehtarik" size={84} />
          </Bob>
        </View>
        <Text style={styles.onMint}>{s.inviteCode}</Text>
        <View style={styles.code} accessible accessibilityLabel={`${s.inviteCode} ${kitchen?.code.split('').join(' ') ?? ''}`}>
          {(kitchen?.code ?? '······').split('').map((c, n) => (
            <Appear key={`${c}${n}`} delay={n * 60} style={styles.letter}>
              <Text style={styles.letterText}>{c}</Text>
            </Appear>
          ))}
        </View>
        <Button icon="share" sound={null} label={s.invite} disabled={!kitchen} onPress={invite} />
        <Quiet icon="edit" label={s.renameKitchen} onPress={onSettings} />
      </View>

      <View style={styles.join}>
        <Text style={styles.heading}>{s.haveCode}</Text>
        <View style={styles.row}>
          <Field
            style={styles.codeField}
            label={s.inviteCode}
            placeholder={s.codePlaceholder}
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={8}
          />
          <Button
            small
            label={s.join}
            color={colors.mint}
            disabled={!DEMO && code.trim().length < 6}
            onPress={async () => {
              if (await run(() => addFriend(code), s.joined)) setCode('');
            }}
          />
        </View>
        <Text style={styles.small}>{s.friendsHint}</Text>
      </View>
      {notice ? <Text selectable accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text> : null}
      <ErrorText>{error}</ErrorText>

      {kitchen && friends.length === 0 && <Text style={styles.body}>{s.noFriends}</Text>}
      {friends.map((f) => {
        const theirs = (recipes ?? []).filter((r) => r.kitchen_id === f.id);
        return (
          <View key={f.id}>
            <View style={styles.row}>
              <Text style={[styles.heading, { flex: 1 }]}>{f.name}</Text>
              <Quiet label={s.removeFriend} onPress={() => setRemoving(f.id)} />
            </View>
            {theirs.length ? <RecipeGrid recipes={theirs} onOpen={onOpen} /> : <Text style={styles.small}>{s.noFriendRecipes}</Text>}
          </View>
        );
      })}
      <Confirm
        open={removing !== null}
        title={s.removeFriendTitle}
        yes={s.removeFriend}
        no={s.keep}
        onNo={() => setRemoving(null)}
        onYes={() => {
          const id = removing!;
          setRemoving(null);
          run(() => removeFriend(id), '');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 18, paddingBottom: TAB_SPACE },
  title: { ...display, fontSize: t.title, lineHeight: 36 },
  heading: { ...display, fontSize: t.large, lineHeight: 30 },
  body: { fontSize: t.body, color: colors.ink, lineHeight: 27 },
  small: { fontSize: t.small, color: colors.muted, lineHeight: 23 },
  onMint: { fontSize: t.small, fontWeight: '700', color: colors.ink, lineHeight: 23 },
  card: { ...border, ...keycap, backgroundColor: colors.mint, borderRadius: 24, padding: 16, gap: 10, marginBottom: 4 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { ...display, fontSize: 26, lineHeight: 34 },
  code: { flexDirection: 'row', gap: 6 },
  letter: { ...border, flex: 1, backgroundColor: colors.card, borderRadius: 12, alignItems: 'center', paddingVertical: 6 },
  letterText: { ...display, fontSize: 30, lineHeight: 40 },
  join: { ...border, backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 10 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  codeField: { flex: 1, minWidth: 0, fontWeight: '700' },
  notice: { fontSize: t.body, fontWeight: '700', color: colors.ink, backgroundColor: colors.butter, borderRadius: 12, padding: 12 },
});
