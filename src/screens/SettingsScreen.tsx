import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { NativeEnvironmentInfo } from '../../modules/voca-intent-bridge/src';
import { COLORS } from '../theme/colors';
import type { AppSettings } from '../types/voca';

interface Props {
  settings: AppSettings;
  envInfo: NativeEnvironmentInfo;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetMockRecords: () => void;
  onClearLogs: () => void;
}

export const SettingsScreen: React.FC<Props> = ({
  settings,
  envInfo,
  onUpdateSettings,
  onResetMockRecords,
  onClearLogs,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const confirmReset = () => {
    Alert.alert(
      'Reset Mock Records',
      'Restore seeded mock food, notes, reminders, calendar, expenses, and personal records?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            onResetMockRecords();
            setStatusMessage('Mock records reset to initial test fixtures.');
          },
        },
      ]
    );
  };

  const confirmClearLogs = () => {
    Alert.alert('Clear Diagnostics', 'Delete all recorded diagnostic log entries?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          onClearLogs();
          setStatusMessage('Diagnostic logs cleared.');
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Voice & Safety Controls</Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Auto-Listen on Launch</Text>
            <Text style={styles.sub}>
              Open Voice Lab and start the microphone automatically on app launch (ideal for
              &quot;Hey Google, open Voca&quot;).
            </Text>
          </View>
          <Switch
            value={settings.autoListenOnLaunch}
            onValueChange={(v) => onUpdateSettings({ autoListenOnLaunch: v })}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Spoken Feedback (TTS)</Text>
            <Text style={styles.sub}>Speak execution confirmations via Android TTS.</Text>
          </View>
          <Switch
            value={settings.spokenFeedbackEnabled}
            onValueChange={(v) => onUpdateSettings({ spokenFeedbackEnabled: v })}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Confirm Destructive Operations</Text>
            <Text style={styles.sub}>Require confirm: true on deleteFood/Note/Event.</Text>
          </View>
          <Switch
            value={settings.confirmDestructiveActions}
            onValueChange={(v) => onUpdateSettings({ confirmDestructiveActions: v })}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Optional Gemini API Processing (Disabled by Default)</Text>
        <Text style={styles.sub}>
          Distinct from Gemini Android Assistant. Voca runs 100% offline using local rules without
          any API key. Never embed a shared production secret in the APK; use a secure proxy for
          anything beyond local testing.
        </Text>

        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[
              styles.modeBtn,
              settings.aiProcessingMode === 'local_rules' && styles.modeBtnActive,
            ]}
            onPress={() => onUpdateSettings({ aiProcessingMode: 'local_rules' })}
          >
            <Text style={styles.btnText}>Local Rules (Offline)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.modeBtn,
              settings.aiProcessingMode === 'gemini_api_optional' && styles.modeBtnActive,
            ]}
            onPress={() => onUpdateSettings({ aiProcessingMode: 'gemini_api_optional' })}
          >
            <Text style={styles.btnText}>Optional Gemini API</Text>
          </TouchableOpacity>
        </View>

        {settings.aiProcessingMode === 'gemini_api_optional' ? (
          <View style={styles.apiBox}>
            <Text style={styles.label}>Secure Proxy Endpoint (Recommended)</Text>
            <TextInput
              style={styles.input}
              value={settings.geminiProxyUrl}
              onChangeText={(v) => onUpdateSettings({ geminiProxyUrl: v })}
              placeholder="https://your-proxy.example.com/gemini"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
            />
            <Text style={styles.label}>Local Testing API Key (Optional, stored locally only)</Text>
            <TextInput
              style={styles.input}
              value={settings.geminiApiKey}
              onChangeText={(v) => onUpdateSettings({ geminiApiKey: v })}
              placeholder="Leave empty when using proxy or offline mode"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
              autoCapitalize="none"
            />
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Data & Diagnostics Management</Text>
        <View style={styles.modeRow}>
          <TouchableOpacity style={styles.dangerBtn} onPress={confirmReset}>
            <Text style={styles.btnText}>Reset Mock Records</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dangerBtn} onPress={confirmClearLogs}>
            <Text style={styles.btnText}>Clear Diagnostics</Text>
          </TouchableOpacity>
        </View>
        {statusMessage ? <Text style={styles.status}>{statusMessage}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Build & Environment Information</Text>
        <Text style={styles.infoLine}>App Name: Voca (Personal AI Manager)</Text>
        <Text style={styles.infoLine}>Package / Application ID: {envInfo.packageName}</Text>
        <Text style={styles.infoLine}>URI Scheme: voca://</Text>
        <Text style={styles.infoLine}>Framework: Expo SDK 58 · React Native 0.88 · TypeScript</Text>
        <Text style={styles.infoLine}>
          Android Release: {envInfo.androidRelease} (SDK {envInfo.androidSdkInt})
        </Text>
        <Text style={styles.infoLine}>
          AppFunctions Status:{' '}
          {envInfo.appFunctionsPlatformSupported
            ? 'Android 16+ (API 36+) detected'
            : 'Requires Android 16 (API 36) + Connected Apps Platform; unavailable on Android 13'}
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 32, gap: 12 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  cardTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { color: COLORS.text, fontSize: 13, fontWeight: '600' },
  sub: { color: COLORS.textMuted, fontSize: 11, lineHeight: 16 },
  modeRow: { flexDirection: 'row', gap: 8 },
  modeBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeBtnActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentDark },
  btnText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  apiBox: { gap: 6, marginTop: 4 },
  input: {
    backgroundColor: COLORS.bg,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 12,
  },
  dangerBtn: {
    flex: 1,
    backgroundColor: '#7F1D1D',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  status: { color: COLORS.success, fontSize: 12, fontWeight: '600' },
  infoLine: { color: COLORS.textMuted, fontSize: 12 },
});
