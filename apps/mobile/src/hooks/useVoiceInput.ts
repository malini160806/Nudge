import { useState } from 'react';
import type { ExpoSpeechRecognitionModule as ExpoSpeechRecognitionModuleType, useSpeechRecognitionEvent as useSpeechRecognitionEventType } from 'expo-speech-recognition';

// expo-speech-recognition is a custom native module — not part of Expo Go's
// bundled module set. Its native binding throws as soon as it's imported
// (`requireNativeModule` has no fallback), so `useVoiceInput` must resolve to
// one of two fixed implementations at module load, never branch inside a
// single hook body: that keeps the same hooks called in the same order for
// the whole life of the app, which is what React actually requires. Probe
// with try/catch (not an environment-flag check) — expo-constants'
// executionEnvironment can itself be unpopulated this early in module load,
// so trusting it can go wrong in exactly the way catching the real failure can't.
let isNativeAvailable = true;
try {
  require('expo-speech-recognition');
} catch {
  isNativeAvailable = false;
}

function useVoiceInputStub() {
  return {
    listening: false,
    start: () => Promise.resolve(),
    stop: () => undefined,
  };
}

function useVoiceInputNative(onFinalTranscript: (text: string) => void) {
  const { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } = require('expo-speech-recognition') as {
    ExpoSpeechRecognitionModule: typeof ExpoSpeechRecognitionModuleType;
    useSpeechRecognitionEvent: typeof useSpeechRecognitionEventType;
  };
  const [listening, setListening] = useState(false);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript;
    if (transcript && event.isFinal) onFinalTranscript(transcript);
  });
  useSpeechRecognitionEvent('error', () => setListening(false));

  async function start() {
    const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!result.granted) return;
    ExpoSpeechRecognitionModule.start({ lang: 'en-US', interimResults: true, continuous: false });
  }

  function stop() {
    ExpoSpeechRecognitionModule.stop();
  }

  return { listening, start, stop };
}

export const useVoiceInput: (onFinalTranscript: (text: string) => void) => { listening: boolean; start: () => void | Promise<void>; stop: () => void } =
  isNativeAvailable ? useVoiceInputNative : useVoiceInputStub;
