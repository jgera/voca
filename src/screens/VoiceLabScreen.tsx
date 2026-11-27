import * as Clipboard from 'expo-clipboard';
import * as Speech from 'expo-speech';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { VOICE_LAB_SAMPLE_COMMANDS } from '../registry/capabilitiesCatalog';
import type { DispatchOutcome } from '../services/commandDispatcher';
import { COLORS } from '../theme/colors';

interface Props {
  onRunVoiceText: (text: string) => Promise<DispatchOutcome>;
  autoStartNonce?: number;
}

export const VoiceLabScreen: React.FC<Props> = ({ onRunVoiceText, autoStartNonce = 0 }) => {
  const [commandInput, setCommandInput] = useState(
    'Hey Google, log two chapatis and dal for breakfast using Voca.'
  );
  const [recognizing, setRecognizing] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<DispatchOutcome | null>(null);
  const [copiedBanner, setCopiedBanner] = useState<string | null>(null);
  const lastHandledNonceRef = useRef(0);

  useSpeechRecognitionEvent('start', () => {
    setRecognizing(true);
    setSpeechError(null);
  });

  useSpeechRecognitionEvent('end', () => {
    setRecognizing(false);
  });

  useSpeechRecognitionEvent('error', (event) => {
    setRecognizing(false);
    setSpeechError(`${event.error}: ${event.message}`);
  });

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results?.[0]?.transcript || '';
    if (transcript) {
      setRecognizedText(transcript);
      setCommandInput(transcript);
      if (event.isFinal) {
        onRunVoiceText(transcript).then(setLastOutcome).catch(() => {});
      }
    }
  });

  const startListening = useCallback(async () => {
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setSpeechError('Microphone or speech recognition permission denied.');
        return;
      }
      setRecognizedText('');
      Speech.stop();
      ExpoSpeechRecognitionModule.start({
        lang: 'en-IN',
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
      });
    } catch (err) {
      setSpeechError(err instanceof Error ? err.message : 'Speech recognition unavailable on this runtime.');
    }
  }, []);

  useEffect(() => {
    if (autoStartNonce > 0 && autoStartNonce !== lastHandledNonceRef.current && !recognizing) {
      lastHandledNonceRef.current = autoStartNonce;
      const timer = setTimeout(() => {
        startListening().catch(() => {});
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [autoStartNonce, recognizing, startListening]);

  const handleToggleMic = async () => {
    if (recognizing) {
      try {
        ExpoSpeechRecognitionModule.stop();
      } catch {
        setRecognizing(false);
      }
      return;
    }

    await startListening();
  };

  const handleExecuteInput = async () => {
    if (!commandInput.trim()) return;
    setRecognizedText(commandInput.trim());
    const outcome = await onRunVoiceText(commandInput.trim());
    setLastOutcome(outcome);
  };

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    setCopiedBanner(`Copied: "${text}"`);
    setTimeout(() => setCopiedBanner(null), 2200);
  };

  const handleTestTts = () => {
    const textToSpeak =
      lastOutcome?.results.map((r) => r.spokenText).join(' ') ||
      'Voca text to speech verification successful. Logged two chapatis and dal for breakfast.';
    Speech.stop();
    Speech.speak(textToSpeak, { language: 'en-IN', rate: 1.0 });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.noticeCard}>
        <Text style={styles.noticeTitle}>In-App Voice Fallback vs. Gemini Assistant</Text>
        <Text style={styles.noticeText}>
          This Voice Lab tests Voca&apos;s local microphone fallback (Android SpeechRecognizer +
          expo-speech). Direct &quot;Hey Google&quot; Gemini invocation happens outside this screen
          via Android App Actions / Intents and is logged in Diagnostic Logs.
        </Text>
      </View>

      {/* Microphone + Manual Input */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>In-App Microphone & Parser Tester</Text>
        <TextInput
          style={styles.input}
          value={commandInput}
          onChangeText={setCommandInput}
          multiline
          placeholder="Speak or enter a command..."
          placeholderTextColor={COLORS.textMuted}
        />
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.micBtn, recognizing && styles.micBtnActive]}
            onPress={handleToggleMic}
          >
            <Text style={styles.btnText}>
              {recognizing ? 'Stop Listening' : 'Start Mic Fallback'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleExecuteInput}>
            <Text style={styles.btnText}>Parse & Execute</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.ttsBtn} onPress={handleTestTts}>
          <Text style={styles.btnText}>Test Text-to-Speech (TTS)</Text>
        </TouchableOpacity>
        {speechError ? <Text style={styles.errorText}>{speechError}</Text> : null}
      </View>

      {/* Inspection Output */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Execution Inspection</Text>
        <Text style={styles.label}>Recognized / Input Text</Text>
        <Text style={styles.mono}>{recognizedText || '—'}</Text>

        <Text style={styles.label}>Parsed Function & Parameters</Text>
        <Text style={styles.mono}>
          {lastOutcome
            ? JSON.stringify(
                lastOutcome.parsedCommands.map((c) => ({
                  function: c.functionName,
                  parser: c.parserSource,
                  params: c.params,
                })),
                null,
                2
              )
            : '—'}
        </Text>

        <Text style={styles.label}>Function Response</Text>
        <Text style={styles.mono}>
          {lastOutcome
            ? lastOutcome.results.map((r) => `${r.ok ? 'OK' : 'ERR'}: ${r.summary}`).join('\n')
            : '—'}
        </Text>
      </View>

      {/* Sample Commands Catalog */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Gemini & Voice Lab Sample Commands</Text>
        {copiedBanner ? <Text style={styles.copied}>{copiedBanner}</Text> : null}
        {VOICE_LAB_SAMPLE_COMMANDS.map((item) => (
          <View key={item.command} style={styles.sampleItem}>
            <Text style={styles.sampleCategory}>{item.category}</Text>
            <Text style={styles.sampleCmd}>{item.command}</Text>
            <Text style={styles.sampleNotes}>{item.notes}</Text>
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.smallBtn}
                onPress={() => handleCopy(item.command)}
              >
                <Text style={styles.smallBtnText}>Copy Command</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.smallBtnAccent}
                onPress={async () => {
                  setCommandInput(item.command);
                  setRecognizedText(item.command);
                  setLastOutcome(await onRunVoiceText(item.command));
                }}
              >
                <Text style={styles.smallBtnText}>Run in Fallback</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 32, gap: 12 },
  noticeCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.purple,
  },
  noticeTitle: { color: COLORS.purple, fontSize: 13, fontWeight: '700' },
  noticeText: { color: COLORS.textMuted, fontSize: 12, marginTop: 4, lineHeight: 17 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  cardTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  input: {
    backgroundColor: COLORS.bg,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    minHeight: 64,
    fontSize: 13,
  },
  btnRow: { flexDirection: 'row', gap: 8 },
  micBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.accent,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  micBtnActive: { backgroundColor: '#7F1D1D', borderColor: COLORS.danger },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.accentDark,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  ttsBtn: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  errorText: { color: COLORS.danger, fontSize: 12 },
  label: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700', marginTop: 4 },
  mono: {
    backgroundColor: COLORS.bg,
    color: COLORS.text,
    fontSize: 11,
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  copied: { color: COLORS.success, fontSize: 12, fontWeight: '600' },
  sampleItem: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 4,
  },
  sampleCategory: { color: COLORS.accent, fontSize: 11, fontWeight: '700' },
  sampleCmd: { color: COLORS.text, fontSize: 13, fontWeight: '600' },
  sampleNotes: { color: COLORS.textMuted, fontSize: 11 },
  smallBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: 'center',
  },
  smallBtnAccent: {
    flex: 1,
    backgroundColor: COLORS.accentDark,
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: 'center',
  },
  smallBtnText: { color: COLORS.text, fontSize: 11, fontWeight: '700' },
});
