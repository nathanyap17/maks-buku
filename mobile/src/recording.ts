import { createAudioPlayer, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, type AudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { ApiError } from './errors';
import { muteSounds, play } from './sound';
import { s } from './strings';

/**
 * Two-tap push-to-talk: toggle() starts recording, and the next toggle() stops it
 * and returns the file URI (web: .webm, Android: .m4a — both accepted by the backend).
 */
export function usePushToTalk() {
  // HIGH_QUALITY uses m4a/AAC on Android and audio/webm on web.
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const active = useRef(false);
  const busy = useRef(false);

  const toggle = useCallback(async (): Promise<string | null> => {
    if (busy.current) return null; // a double tap must not start and stop at once
    busy.current = true;
    try {
      if (active.current) {
        active.current = false;
        setRecording(false);
        await recorder.stop();
        // Restore playback routing after recording.
        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
        muteSounds(false);
        play('heard');
        if (!recorder.uri) throw new ApiError(s.errorGeneric);
        return recorder.uri;
      }
      stopAnswer(); // don't record the app's own voice
      if (Platform.OS !== 'web' && !(await requestRecordingPermissionsAsync()).granted) throw new ApiError(s.errorMic);
      play('listen');
      muteSounds(true);
      await new Promise((r) => setTimeout(r, 260)); // let the chime finish first
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true, interruptionMode: 'doNotMix' });
      await recorder.prepareToRecordAsync();
      recorder.record();
      active.current = true;
      setRecording(true);
      return null;
    } catch (e) {
      active.current = false;
      setRecording(false);
      muteSounds(false);
      throw e instanceof ApiError ? e : new ApiError(s.errorMic);
    } finally {
      busy.current = false;
    }
  }, [recorder]);

  // Leaving the screen mid-recording: expo-audio releases the recorder, so only the sounds need restoring.
  useEffect(
    () => () => {
      if (!active.current) return;
      muteSounds(false);
      setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    },
    [],
  );

  return { toggle, recording };
}

let answer: AudioPlayer | null = null;

export function stopAnswer() {
  answer?.remove();
  answer = null;
}

/** Play the base64 mp3 from /api/recipes/ask. A new answer replaces the one playing. */
export function playAnswer(base64: string) {
  stopAnswer();
  answer = createAudioPlayer({ uri: `data:audio/mpeg;base64,${base64}` });
  answer.play();
}
