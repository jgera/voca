import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { DiagnosticLogEntry } from '../types/voca';
import { COLORS } from '../theme/colors';

interface Props {
  logs: DiagnosticLogEntry[];
  onClearLogs: () => void;
}

export const LogsScreen: React.FC<Props> = ({ logs, onClearLogs }) => {
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const buildSanitizedJson = () =>
    JSON.stringify(
      {
        app: 'Voca',
        package: 'com.concergious.voca',
        exportedAt: new Date().toISOString(),
        entryCount: logs.length,
        logs,
      },
      null,
      2
    );

  const handleShareJson = async () => {
    const json = buildSanitizedJson();
    await Share.share({
      title: 'Voca Diagnostic Logs (JSON)',
      message: json,
    });
  };

  const handleCopyJson = async () => {
    await Clipboard.setStringAsync(buildSanitizedJson());
    setExportStatus('Diagnostic JSON copied to clipboard.');
    setTimeout(() => setExportStatus(null), 2200);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>Diagnostic Logs ({logs.length})</Text>
        <Text style={styles.subtitle}>
          Captures Intent actions, extras, URIs, app lifecycle state, parsed parameters, and errors.
        </Text>
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleShareJson}>
            <Text style={styles.btnText}>Export JSON</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleCopyJson}>
            <Text style={styles.btnText}>Copy JSON</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dangerBtn} onPress={onClearLogs}>
            <Text style={styles.btnText}>Clear</Text>
          </TouchableOpacity>
        </View>
        {exportStatus ? <Text style={styles.banner}>{exportStatus}</Text> : null}
      </View>

      {logs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No diagnostic events recorded yet. Trigger a capability test, Voice Lab command, or ADB
            Intent.
          </Text>
        </View>
      ) : (
        logs.map((entry) => (
          <View key={entry.id} style={styles.logCard}>
            <View style={styles.logTop}>
              <Text style={styles.sourceTag}>
                {entry.invocationSource}
                {entry.sourceVerifiable ? ' · verifiable' : ' · inferred'}
              </Text>
              <Text style={styles.stateTag}>{entry.appState}</Text>
            </View>
            <Text style={styles.timestamp}>{entry.timestamp}</Text>
            {entry.duplicateIgnored ? (
              <Text style={styles.dupBadge}>DUPLICATE INTENT IGNORED</Text>
            ) : null}
            <Line label="Intent Action" value={entry.intentAction} />
            <Line label="Data URI" value={entry.dataUri} />
            <Line
              label="Intent Extras"
              value={entry.intentExtras ? JSON.stringify(entry.intentExtras) : null}
            />
            <Line label="Recognized Text" value={entry.recognizedText} />
            <Line label="Executed Function" value={entry.parsedFunction} />
            <Line
              label="Parsed Params"
              value={entry.parsedParameters ? JSON.stringify(entry.parsedParameters) : null}
            />
            <Line label="Result" value={entry.resultSummary} />
            {entry.error ? <Text style={styles.errText}>Error: {entry.error}</Text> : null}
          </View>
        ))
      )}
    </ScrollView>
  );
};

const Line: React.FC<{ label: string; value: string | null }> = ({ label, value }) => {
  if (!value) return null;
  return (
    <Text style={styles.line}>
      <Text style={styles.lineLabel}>{label}: </Text>
      {value}
    </Text>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 32, gap: 10 },
  headerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  subtitle: { color: COLORS.textMuted, fontSize: 12 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.accentDark,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  dangerBtn: {
    paddingHorizontal: 14,
    backgroundColor: '#7F1D1D',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  banner: { color: COLORS.success, fontSize: 12, fontWeight: '600' },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { color: COLORS.textMuted, fontSize: 13, textAlign: 'center' },
  logCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  logTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sourceTag: { color: COLORS.accent, fontSize: 11, fontWeight: '700' },
  stateTag: { color: COLORS.warning, fontSize: 11, fontWeight: '700' },
  timestamp: { color: COLORS.textMuted, fontSize: 10 },
  dupBadge: {
    color: COLORS.warning,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  line: { color: COLORS.text, fontSize: 12 },
  lineLabel: { color: COLORS.textMuted, fontWeight: '700' },
  errText: { color: COLORS.danger, fontSize: 12, fontWeight: '600', marginTop: 2 },
});
