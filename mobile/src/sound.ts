/** Button and event sounds, plus vibration. Made by scripts/build-sounds.py. */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { getSettings } from './settings';

const FILES = {
  tap: require('../assets/sounds/tap.wav'),
  tab: require('../assets/sounds/tab.wav'),
  open: require('../assets/sounds/open.wav'),
  back: require('../assets/sounds/back.wav'),
  tick: require('../assets/sounds/tick.wav'),
  listen: require('../assets/sounds/listen.wav'),
  heard: require('../assets/sounds/heard.wav'),
  success: require('../assets/sounds/success.wav'),
  send: require('../assets/sounds/send.wav'),
  error: require('../assets/sounds/error.wav'),
};
export type Sound = keyof typeof FILES;

const VOLUME = { soft: 0.3, medium: 0.65, loud: 1 };
const players: Partial<Record<Sound, AudioPlayer>> = {};
let muted = false;

/** Silence effects while the microphone is on, so they don't end up in the recording. */
export const muteSounds = (on: boolean) => {
  muted = on;
};

/** Effects mix with music or a video that is already playing. */
export function prepareSounds() {
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

export function play(name: Sound) {
  const { sounds, volume, vibrate } = getSettings();
  if (vibrate && Platform.OS !== 'web') {
    const buzz =
      name === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : name === 'error' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    buzz.catch(() => {});
  }
  if (!sounds || muted) return;
  try {
    const player = (players[name] ??= createAudioPlayer(FILES[name]));
    player.volume = VOLUME[volume];
    player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // a missing sound must never break a button
  }
}
