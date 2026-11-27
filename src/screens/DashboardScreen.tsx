import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeEnvironmentInfo } from '../../modules/voca-intent-bridge/src';
import { CAPABILITY_CATALOG } from '../registry/capabilitiesCatalog';
import type { VocaSnapshot } from '../storage/vocaStore';
import { COLORS, statusColor } from '../theme/colors';
import type { CompatibilityStatus, NativeIntentPayload, TabKey } from '../types/voca';

interface Props {
  snapshot: VocaSnapshot;
  envInfo: NativeEnvironmentInfo;
  lastNativeIntent: NativeIntentPayload | null;
  onSimulateDeepLink: (url: string) => void;
  onRunPrimaryTest: () => void;
  onNavigateTab: (tab: TabKey) => void;
}

export const DashboardScreen: React.FC<Props> = ({
  snapshot,
  envInfo,
  lastNativeIntent,
  onSimulateDeepLink,
  onRunPrimaryTest,
  onNavigateTab,
}) => {
  const counts: Record<CompatibilityStatus, number> = {
    'Not tested': 0,
    Passed: 0,
    Failed: 0,
    Unsupported: 0,
    'Setup required': 0,
    Inconclusive: 0,
  };

  for (const cap of CAPABILITY_CATALOG) {
    const st = snapshot.capabilityStates[cap.id]?.status ?? cap.defaultStatus;
    counts[st] = (counts[st] || 0) + 1;
  }

  const latestLog = snapshot.logs[0] ?? null;
  const lastVoiceLog = snapshot.logs.find(
    (l) => l.invocationSource === 'in_app_voice' || l.invocationSource === 'gemini_assistant'
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroBadge}>ANDROID VOICE INTEGRATION MVP · v2.1</Text>
        <Text style={styles.heroTitle}>Voca Diagnostics</Text>
        <Text style={styles.heroSubtitle}>
          Package: {envInfo.packageName} · Target: Android 13+ · Mock Data Active
        </Text>
      </View>

      {/* Environment & Native Integration Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Environment & Native Bridge</Text>
        <Row
          label="Voca Version"
          value={`2.1 (${envInfo.versionName} / build ${envInfo.versionCode})`}
        />
        <Row
          label="Android Device"
          value={
            envInfo.androidSdkInt > 0
              ? `Android ${envInfo.androidRelease} (API ${envInfo.androidSdkInt}) · ${envInfo.manufacturer} ${envInfo.model}`
              : envInfo.androidRelease
          }
        />
        <Row
          label="Kotlin Intent Bridge"
          value={envInfo.nativeBridgeAvailable ? 'Connected' : 'Unavailable (JS-only)'}
          valueColor={envInfo.nativeBridgeAvailable ? COLORS.success : COLORS.warning}
        />
        <Row
          label="shortcuts.xml Resource"
          value={envInfo.shortcutsXmlPresent ? 'Bundled (@xml/shortcuts)' : 'Not detected in JS runtime'}
          valueColor={envInfo.shortcutsXmlPresent ? COLORS.success : COLORS.warning}
        />
        <Row
          label="Google App / Gemini App"
          value={`Google: ${envInfo.googleAppInstalled ? 'Yes' : 'No'} · Gemini: ${
            envInfo.geminiAppInstalled ? 'Yes' : 'No'
          }`}
        />
        <Row
          label="Android AppFunctions"
          value={
            envInfo.appFunctionsPlatformSupported
              ? 'Platform API 36+ Available'
              : 'Unsupported on Android < 16 (API 36 required)'
          }
          valueColor={envInfo.appFunctionsPlatformSupported ? COLORS.success : COLORS.purple}
        />
      </View>

      {/* Latest Activity Snapshot */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Latest Invocation State</Text>
        <Row
          label="Last Intent"
          value={
            lastNativeIntent
              ? `${lastNativeIntent.action || 'NONE'} (${lastNativeIntent.launchMode} / ${lastNativeIntent.appStateAtReceipt})`
              : latestLog?.intentAction || 'None captured yet'
          }
        />
        <Row
          label="Last Voice / Command"
          value={lastVoiceLog?.recognizedText || latestLog?.recognizedText || 'None yet'}
        />
        <Row
          label="Last Invoked Function"
          value={latestLog?.parsedFunction || 'None yet'}
          valueColor={COLORS.accent}
        />
        <Row
          label="Last Result"
          value={latestLog?.resultSummary || 'Run a test below or send an ADB Intent.'}
        />
      </View>

      {/* Test Results Summary */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Capabilities Test Summary ({CAPABILITY_CATALOG.length} functions)</Text>
        <View style={styles.badgeGrid}>
          {(Object.keys(counts) as CompatibilityStatus[]).map((st) => (
            <View key={st} style={[styles.statPill, { borderColor: statusColor(st) }]}>
              <Text style={[styles.statNumber, { color: statusColor(st) }]}>{counts[st]}</Text>
              <Text style={styles.statLabel}>{st}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Local Mock Store Counts */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Local Mock Store (Clearly Labeled Test Data)</Text>
        <Text style={styles.storeSummary}>
          Food: {snapshot.foods.length} · Notes: {snapshot.notes.length} · Reminders:{' '}
          {snapshot.reminders.length} · Calendar: {snapshot.calendarEvents.length} · Expenses:{' '}
          {snapshot.expenses.length} · Records: {snapshot.personalRecords.length}
        </Text>
      </View>

      {/* Quick Diagnostic Actions */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Verification Actions</Text>
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.primaryBtn} onPress={onRunPrimaryTest}>
            <Text style={styles.btnText}>Run &quot;2 Chapatis + Dal&quot; Test</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => onSimulateDeepLink('voca://test?text=DashboardSelfCheck')}
          >
            <Text style={styles.btnText}>Simulate voca://test</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() =>
              onSimulateDeepLink(
                'voca://app-action/record-food?food=chapati&value=2&unit=piece&meal=MealTypeBreakfast'
              )
            }
          >
            <Text style={styles.btnText}>Simulate App Action URI</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => onNavigateTab('voice_lab')}>
            <Text style={styles.btnText}>Open Voice Lab</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const Row: React.FC<{ label: string; value: string; valueColor?: string }> = ({
  label,
  value,
  valueColor,
}) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, paddingBottom: 32, gap: 12 },
  hero: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroBadge: { color: COLORS.accent, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  heroTitle: { color: COLORS.text, fontSize: 22, fontWeight: '800', marginTop: 4 },
  heroSubtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  cardTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  row: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 6, gap: 2 },
  rowLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '600' },
  rowValue: { color: COLORS.text, fontSize: 13 },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  statPill: {
    width: '31%',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 8,
    borderWidth: 1,
    padding: 8,
    alignItems: 'center',
  },
  statNumber: { fontSize: 18, fontWeight: '800' },
  statLabel: { color: COLORS.textMuted, fontSize: 10, marginTop: 2, textAlign: 'center' },
  storeSummary: { color: COLORS.textMuted, fontSize: 12, lineHeight: 18 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.accentDark,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: COLORS.text, fontSize: 12, fontWeight: '700', textAlign: 'center' },
});
