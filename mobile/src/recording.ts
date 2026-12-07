import { createAudioPlayer, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { Platform } from 'react-native';
import { useCallback, useRef } from 'react';

/**
 * Two-tap push-to-talk hook.
 * begin() starts recording; end() stops and resolves with the file URI
 * (web: .webm, Android: .m4a — both accepted by the backend).
 * Requests mic permission and sets recording audio mode first (CC fix C).
 */
export function usePushToTalk() {
  // HIGH_QUALITY uses m4a/AAC on Android and audio/webm on web.
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const started = useRef(false);

  const begin = useCallback(async () => {
    if (Platform.OS !== 'web') {
      const { requestRecordingPermissionsAsync } = await import('expo-audio');
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) throw new Error('Microphone permission is needed to record your answer.');
    }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    started.current = true;
  }, [recorder]);

  const end = useCallback(async (): Promise<string> => {
    if (!started.current) throw new Error('Not recording.');
    started.current = false;
    await recorder.stop();
    // Restore playback routing after recording.
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
    if (!recorder.uri) throw new Error('Recording failed. Please try again.');
    return recorder.uri;
  }, [recorder]);

  return { begin, end, isRecording: started };
}

/** Decode base64 mp3 from /api/recipes/ask and play it (CC fix B). Returns a player with replay(). */
export function playAnswerAudio(base64: string): { replay: () => void } {
  if (Platform.OS === 'web') {
    const audio = new Audio(`data:audio/mpeg;base64,${base64}`);
    audio.play().catch(() => {});
    return { replay: () => { audio.currentTime = 0; audio.play().catch(() => {}); } };
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const uri = `data:audio/mpeg;base64,${base64}`;
  const player = createAudioPlayer({ uri });
  player.play();
  return { replay: () => { player.seekTo(0); player.play(); } };
}
