import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { getKitchen, messageOf, renameKitchen } from './api';
import { setSettings, useSettings, type Settings as Values } from './settings';
import { play } from './sound';
import { s } from './strings';
import { border, colors, display, text as t } from './theme';
import { Button, ErrorText, Field, Segmented, TopBar } from './ui';

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const now = useSettings();
  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <TopBar title={s.settings} backLabel={s.back} onBack={onBack} />

      <KitchenName />

      <Group title={s.language}>
        <Segmented<Values['lang']>
          value={now.lang}
          onChange={(lang) => setSettings({ lang })}
          options={[
            { value: 'both', label: s.langBoth },
            { value: 'en', label: 'English' },
            { value: 'zh', label: '中文' },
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

function KitchenName() {
  const [saved, setSaved] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    getKitchen()
      .then((k) => {
        setSaved(k.name);
        setName(k.name);
      })
      .catch((e) => setError(messageOf(e)));
  }, []);

  async function save() {
    try {
      const k = await renameKitchen(name.trim());
      setSaved(k.name);
      setName(k.name);
      setError('');
      play('success');
    } catch (e) {
      setError(messageOf(e));
    }
  }

  return (
    <Group title={s.kitchenName}>
      <View style={styles.row}>
        <Field label={s.kitchenName} value={name} onChangeText={setName} maxLength={40} style={{ flex: 1 }} />
        {name.trim() !== '' && name.trim() !== saved && <Button small label={s.saveName} onPress={save} />}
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
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingRight: 8 },
});
