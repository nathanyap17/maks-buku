import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, Modal, StyleSheet, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';

import { messageOf, photoSource, type PhotoOf } from './api';
import { DishArt, Mum } from './DishArt';
import { ApiError } from './errors';
import { Appear } from './motion';
import { play } from './sound';
import { s } from './strings';
import { border, colors, display, text as t } from './theme';
import { Button, ErrorText } from './ui';

/** Take or choose one picture. Null if she changed her mind. */
export async function pickPhoto(from: 'camera' | 'library'): Promise<string | null> {
  if (from === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new ApiError(s.errorCamera);
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85 };
  const result = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? null : (result.assets?.[0]?.uri ?? null);
}

/** A photo from the server, filling its frame. `instead` shows if it can't be loaded. */
export function Photo({ of, version, style, instead, label }: { of: PhotoOf; version: string; style: StyleProp<ImageStyle>; instead: ReactNode; label?: string }) {
  const [source, setSource] = useState<{ uri: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify([of, version]);
  useEffect(() => {
    let here = true;
    setFailed(false);
    const [what, v] = JSON.parse(key) as [PhotoOf, string];
    photoSource(what, v)
      .then((found) => here && setSource(found))
      .catch(() => here && setFailed(true));
    return () => {
      here = false;
    };
  }, [key]);
  if (failed) return <>{instead}</>;
  if (!source) return <View style={style as StyleProp<ViewStyle>} />;
  return <Image source={source} style={style} resizeMode="cover" accessible={!!label} accessibilityLabel={label} onError={() => setFailed(true)} />;
}

const round = (size: number) => ({ ...border, width: size, height: size, borderRadius: size / 2, backgroundColor: colors.butter }) as const;

/** The family's photo of a dish on a round plate, or its drawing. */
export function DishPicture({ recipe, size, steam }: { recipe: { id: string; dish: string; photo?: string }; size: number; steam?: boolean }) {
  const drawing = <DishArt dish={recipe.dish} size={size} steam={steam} />;
  if (!recipe.photo) return drawing;
  return <Photo of={{ recipe: recipe.id }} version={recipe.photo} style={round(size)} instead={drawing} />;
}

/** A kitchen's profile picture: its own photo, a chosen drawing, or the mum from the logo. */
export function Avatar({ kitchen, size }: { kitchen: { id: string; avatar?: string; photo?: string } | null; size: number }) {
  const drawing = kitchen?.avatar ? (
    <View style={[round(size), styles.center]}>
      <DishArt dish={kitchen.avatar} size={size * 0.74} />
    </View>
  ) : (
    <Mum size={size} />
  );
  if (!kitchen?.photo) return drawing;
  return <Photo of={{ kitchen: kitchen.id }} version={kitchen.photo} style={round(size)} instead={drawing} />;
}

/** Slides up to take, choose or remove the photo of a dish. */
export function PhotoSheet({
  open, title, onClose, onPicked, onRemove,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onPicked: (uri: string) => Promise<void>;
  onRemove?: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(job: () => Promise<boolean>) {
    setBusy(true);
    setError('');
    try {
      if (await job()) {
        play('success');
        onClose();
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
      if (uri) await onPicked(uri);
      return uri !== null;
    });

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.shade}>
        <Appear style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          <Button icon="camera" label={s.takePhoto} disabled={busy} onPress={() => pick('camera')} />
          <Button icon="picture" label={s.choosePhoto} color={colors.lavender} disabled={busy} onPress={() => pick('library')} />
          {onRemove && (
            <Button
              icon="undo"
              label={s.useDrawing}
              color={colors.mint}
              disabled={busy}
              onPress={() =>
                run(async () => {
                  await onRemove();
                  return true;
                })
              }
            />
          )}
          <ErrorText>{error}</ErrorText>
          <Button label={busy ? s.savingChanges : s.cancel} color={colors.card} disabled={busy} onPress={onClose} />
        </Appear>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  shade: { flex: 1, backgroundColor: 'rgba(24,34,50,0.55)', justifyContent: 'flex-end' },
  sheet: { ...border, backgroundColor: colors.butter, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 48, gap: 14, width: '100%', maxWidth: 520, alignSelf: 'center' },
  title: { ...display, fontSize: t.large, lineHeight: 30 },
});
