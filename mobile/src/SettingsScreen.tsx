import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { messageOf, renameKitchen, setAvatar, setProfilePhoto } from './api';
import { DISHES } from './dishes';
import { Avatar, pickPhoto } from './photos';
import { setSettings, useSettings, type Settings as Values } from './settings';
import { play } from './sound';
import { s, stacked } from './strings';
import { border, colors, display, text as t } from './theme';
import type { Kitchen } from './types';
import { Button, ErrorText, Field, Press, Segmented, TopBar } from './ui';
import { useKitchen } from './useKitchen';

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const now = useSettings();
  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <TopBar title={s.settings} backLabel={s.back} onBack={onBack} />

      <Profile />

      <Group title={s.language}>
        <Segmented<Values['lang']>
          value={now.lang}
          onChange={(lang) => setSettings({ lang })}
          options={[
            { value: 'both', label: 'English\n中文' },
            { value: 'en', label: 'English' },
            { value: 'zh', label: '中文' },
            { value: 'ms', label: 'Melayu' },
          ]}
        />
      </Group>

      <Group title={s.soundSection}>
        <Toggle label={s.sounds} name="sounds" />
        {now.sounds && (
          <>
            <Text style={styles.label}>{s.volume}</Text>
            <Segmented<Values['volume']>
              value={now.volume}
              onChange={(volume) => {
                setSettings({ volume });
                play('success'); // hear the new level
              }}
              options={[
                { value: 'soft', label: s.soft },
                { value: 'medium', label: s.medium },
                { value: 'loud', label: s.loud },
              ]}
            />
          </>
        )}
        <Toggle label={s.vibrate} name="vibrate" />
        <Toggle label={s.speak} name="speak" />
      </Group>

      <Group title={s.cooking}>
        <Toggle label={s.awake} name="awake" />
      </Group>

      <Group title={s.privacy}>
        <Text style={styles.body}>{s.privacyText}</Text>
      </Group>
    </ScrollView>
  );
}

/** Picture and name, as friends see them. */
function Profile() {
  const [error, setError] = useState('');
  const { kitchen, setKitchen } = useKitchen((e) => setError(messageOf(e)));
  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const name = typed ?? kitchen?.name ?? '';

  async function run(job: () => Promise<Kitchen | null>) {
    setBusy(true);
    setError('');
    try {
      const next = await job();
      if (next) {
        setKitchen(next);
        play('success');
      }
    } catch (e) {
      play('error');
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  const pick = (from: 'camera' | 'library') =>
    run(async () => {
      const uri = await pickPhoto(from);
      return uri ? setProfilePhoto(uri) : null;
    });
  const saveName = () =>
    run(async () => {
      const next = await renameKitchen(name.trim());
      setTyped(null);
      return next;
    });

  return (
    <Group title={s.profilePicture}>
      <View style={[styles.row, { gap: 16 }]}>
        <Avatar kitchen={kitchen} size={112} />
        <View style={{ flex: 1, gap: 8 }}>
          <Button small icon="camera" label={stacked('takePhoto')} disabled={busy || !kitchen} onPress={() => pick('camera')} />
          <Button small icon="picture" label={stacked('choosePhoto')} color={colors.lavender} disabled={busy || !kitchen} onPress={() => pick('library')} />
        </View>
      </View>
      <Text style={styles.hint}>{s.orDrawing}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.strip}>
        {['', ...Object.keys(DISHES)].map((avatar) => {
          const on = !!kitchen && !kitchen.photo && (kitchen.avatar ?? '') === avatar;
          return (
            <Press
              key={avatar}
              flat
              sound={null}
              label={avatar || s.mumDrawing}
              selected={on}
              disabled={busy || !kitchen}
              onPress={() => run(() => setAvatar(kitchen!.name, avatar))}
              style={[styles.choice, on && { borderColor: colors.pen }]}
            >
              <Avatar kitchen={{ id: '', avatar }} size={64} />
            </Press>
          );
        })}
      </ScrollView>
      <Text style={styles.title}>{s.kitchenName}</Text>
      <View style={styles.row}>
        <Field label={s.kitchenName} value={name} onChangeText={setTyped} maxLength={40} style={{ flex: 1 }} />
        {kitchen && name.trim() !== '' && name.trim() !== kitchen.name && <Button small label={s.saveName} disabled={busy} onPress={saveName} />}
      </View>
      <Text style={styles.hint}>{s.kitchenNameHint}</Text>
      <ErrorText>{error}</ErrorText>
    </Group>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </View>
  );
}

function Toggle({ label, name }: { label: string; name: 'sounds' | 'vibrate' | 'speak' | 'awake' }) {
  const on = useSettings()[name];
  return (
    <View style={styles.toggle}>
      <Text style={[styles.label, { flex: 1 }]}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={on}
        onValueChange={(v) => {
          setSettings({ [name]: v });
          play('tick');
        }}
        trackColor={{ true: colors.mint, false: '#C4D3DF' }}
        thumbColor={colors.ink}
        style={{ transform: [{ scale: 1.2 }] }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 16, paddingBottom: 48 },
  group: { ...border, backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 12 },
  title: { ...display, fontSize: t.large, lineHeight: 30 },
  label: { fontSize: t.body, color: colors.ink, lineHeight: 26 },
  body: { fontSize: t.body, color: colors.ink, lineHeight: 27 },
  hint: { fontSize: t.small, color: colors.muted },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  strip: { paddingHorizontal: 16, gap: 4 },
  choice: { borderWidth: 4, borderColor: 'transparent', borderRadius: 40, padding: 2 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingRight: 8 },
});
