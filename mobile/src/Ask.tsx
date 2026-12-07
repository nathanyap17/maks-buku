import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ask, messageOf, type Said } from './api';
import { DEMO } from './demo';
import { DishArt } from './DishArt';
import { Icon } from './icons';
import { Appear, Bob, Rings, VoiceBars } from './motion';
import { playAnswer, usePushToTalk } from './recording';
import { getSettings } from './settings';
import { play } from './sound';
import { s } from './strings';
import { border, colors, display, keycap, TAB_SPACE, text as t } from './theme';
import { Button, ErrorText, Field, Press, Quiet, useTyping } from './ui';

interface Turn {
  id: number;
  question: string;
  answer: string;
  audio: string | null;
  spoken: boolean;
}

const MIC = 112;

/** Stove-side: one big round button, and the conversation so far. */
export function Ask() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [typed, setTyped] = useState('');
  const typing = useTyping();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { toggle, recording } = usePushToTalk();
  const scroll = useRef<ScrollView>(null);
  const field = useRef<TextInput>(null);

  /** Put a misheard question in the box, ready to correct and ask again. */
  function fix(question: string) {
    setTyped(question);
    field.current?.focus();
  }

  async function send(said: Said) {
    setBusy(true);
    setError('');
    try {
      const res = await ask(said);
      setTurns((now) => [...now, { id: now.length, question: res.transcript, answer: res.answer, audio: res.audio_base64, spoken: !!said.audioUri }]);
      setTyped('');
      if (res.audio_base64 && getSettings().speak) playAnswer(res.audio_base64);
      else play('success');
    } catch (e) {
      play('error');
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  async function mic() {
    if (DEMO) return send({});
    setError('');
    try {
      const uri = await toggle();
      if (uri) await send({ audioUri: uri });
    } catch (e) {
      setError(messageOf(e));
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={styles.wrap}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
      >
        <Text style={styles.title}>{s.askTitle}</Text>
        {turns.length === 0 && (
          <View style={styles.intro}>
            <Bob>
              <DishArt dish="noodles" size={130} steam />
            </Bob>
            <Text style={styles.body}>{DEMO ? s.demoAskHint : s.askHint}</Text>
          </View>
        )}
        {turns.map((turn, n) => (
          <View key={turn.id} style={{ gap: 10 }}>
            <Appear style={styles.question}>
              <Text style={styles.body}>{turn.question}</Text>
            </Appear>
            {turn.spoken && n === turns.length - 1 && (
              <View style={styles.fix}>
                <Quiet icon="edit" label={s.fixQuestion} onPress={() => fix(turn.question)} />
              </View>
            )}
            <Appear delay={150} style={styles.answer}>
              <Text style={styles.answerText}>{turn.answer}</Text>
              {turn.audio && <Quiet icon="sound" label={s.playAgain} onPress={() => playAnswer(turn.audio!)} />}
            </Appear>
          </View>
        ))}
        <ErrorText>{error}</ErrorText>
      </ScrollView>

      <View style={[styles.dock, typing && { paddingBottom: 14 }]}>
        <View style={styles.micRow}>
          <View style={{ width: MIC, height: MIC }}>
            {recording && <Rings size={MIC} color={colors.mint} />}
            <Press
              sound={null}
              label={recording ? s.listening : s.askVoice}
              disabled={busy}
              onPress={mic}
              style={[styles.mic, { backgroundColor: recording ? colors.mint : colors.marigold }]}
            >
              {busy || recording ? <VoiceBars small /> : <Icon name="mic" size={58} />}
            </Press>
          </View>
          <Text style={styles.micLabel}>{recording ? s.listening : busy ? s.thinking : DEMO ? s.demoAsk : s.askVoice}</Text>
        </View>
        <View style={styles.row}>
          <Field
            ref={field}
            style={{ flex: 1 }}
            placeholder={s.askPlaceholder}
            value={typed}
            onChangeText={setTyped}
            returnKeyType="send"
            onSubmitEditing={() => typed.trim() && !busy && send({ text: typed.trim() })}
          />
          <Button small label={s.ask} color={colors.lavender} disabled={busy || !typed.trim()} onPress={() => send({ text: typed.trim() })} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  wrap: { padding: 16, gap: 18, flexGrow: 1 },
  title: { ...display, fontSize: t.title, lineHeight: 36 },
  intro: { alignItems: 'center', justifyContent: 'center', gap: 20, flex: 1, paddingVertical: 24 },
  body: { fontSize: t.body, color: colors.ink, lineHeight: 27 },
  question: { alignSelf: 'flex-end', maxWidth: '86%', backgroundColor: colors.marigold, ...border, borderRadius: 20, borderBottomRightRadius: 4, paddingHorizontal: 16, paddingVertical: 10 },
  fix: { alignSelf: 'flex-end', marginTop: -8 },
  answer: { alignSelf: 'flex-start', maxWidth: '92%', backgroundColor: colors.card, ...border, borderRadius: 20, borderBottomLeftRadius: 4, padding: 16, gap: 4, alignItems: 'flex-start' },
  answerText: { ...display, fontSize: 24, lineHeight: 32 },
  dock: { backgroundColor: colors.butter, borderTopWidth: 2, borderColor: colors.ink, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 18, paddingHorizontal: 16, gap: 14, paddingBottom: TAB_SPACE },
  micRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  mic: { ...border, ...keycap, width: MIC, height: MIC, borderRadius: MIC / 2, alignItems: 'center', justifyContent: 'center' },
  micLabel: { ...display, fontSize: t.large, lineHeight: 30, flex: 1 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
});
