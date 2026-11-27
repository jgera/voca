import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CAPABILITY_CATALOG, TEST_MATRIX_TEMPLATE } from '../registry/capabilitiesCatalog';
import type { VocaSnapshot } from '../storage/vocaStore';
import { COLORS, statusColor } from '../theme/colors';
import type { CapabilityDefinition, CompatibilityStatus } from '../types/voca';

interface Props {
  snapshot: VocaSnapshot;
  onTestCapability: (cap: CapabilityDefinition) => void;
  onSetStatus: (capId: string, status: CompatibilityStatus) => void;
}

const ALL_STATUSES: CompatibilityStatus[] = [
  'Not tested',
  'Passed',
  'Failed',
  'Unsupported',
  'Setup required',
  'Inconclusive',
];

export const CapabilitiesScreen: React.FC<Props> = ({
  snapshot,
  onTestCapability,
  onSetStatus,
}) => {
  const [showMatrix, setShowMatrix] = useState(false);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Function Capabilities</Text>
            <Text style={styles.subtitle}>
              Execute local registry tests or record real-device Gemini outcomes.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.toggleBtn}
            onPress={() => setShowMatrix((prev) => !prev)}
          >
            <Text style={styles.toggleBtnText}>
              {showMatrix ? 'Show Functions' : 'View Test Matrix'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {showMatrix ? (
        <View style={styles.matrixCard}>
          <Text style={styles.cardTitle}>Test Results Matrix (Physical Gemini Tests Pending)</Text>
          {TEST_MATRIX_TEMPLATE.map((row) => (
            <View key={row.capability} style={styles.matrixRow}>
              <Text style={styles.matrixCap}>{row.capability}</Text>
              <Text style={styles.matrixMeta}>Direct Intent: {row.directIntent}</Text>
              <Text style={styles.matrixMeta}>App Actions: {row.appActions}</Text>
              <Text style={styles.matrixMeta}>Gemini: {row.gemini}</Text>
              <Text style={styles.matrixMeta}>In-App Voice: {row.inAppVoice}</Text>
            </View>
          ))}
        </View>
      ) : (
        CAPABILITY_CATALOG.map((cap) => {
          const runtime = snapshot.capabilityStates[cap.id];
          const status = runtime?.status ?? cap.defaultStatus;
          return (
            <View key={cap.id} style={styles.capCard}>
              <View style={styles.capHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.moduleLabel}>{cap.moduleName}</Text>
                  <Text style={styles.fnName}>{cap.functionName}</Text>
                </View>
                <View style={[styles.statusBadge, { borderColor: statusColor(status) }]}>
                  <Text style={[styles.statusText, { color: statusColor(status) }]}>{status}</Text>
                </View>
              </View>

              <Text style={styles.metaText}>
                <Text style={styles.metaBold}>Inputs: </Text>
                {cap.inputRequirements}
              </Text>
              <Text style={styles.metaText}>
                <Text style={styles.metaBold}>Mechanism: </Text>
                {cap.invocationMechanism}
              </Text>

              {runtime?.lastResult ? (
                <View style={styles.resultBox}>
                  <Text style={styles.resultText}>{runtime.lastResult}</Text>
                </View>
              ) : null}

              <View style={styles.actionsRow}>
                <TouchableOpacity style={styles.testBtn} onPress={() => onTestCapability(cap)}>
                  <Text style={styles.testBtnText}>Run Local Test</Text>
                </TouchableOpacity>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusChips}>
                  {ALL_STATUSES.map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.chip,
                        status === st && { borderColor: statusColor(st), backgroundColor: COLORS.surfaceAlt },
                      ]}
                      onPress={() => onSetStatus(cap.id, st)}
                    >
                      <Text style={styles.chipText}>{st}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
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
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  subtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  toggleBtn: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.accent,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  toggleBtnText: { color: COLORS.accent, fontSize: 11, fontWeight: '700' },
  matrixCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  cardTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  matrixRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    gap: 2,
  },
  matrixCap: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
  matrixMeta: { color: COLORS.textMuted, fontSize: 11 },
  capCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  capHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  moduleLabel: { color: COLORS.accent, fontSize: 10, fontWeight: '700' },
  fnName: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
  statusBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  metaText: { color: COLORS.textMuted, fontSize: 12 },
  metaBold: { color: COLORS.text, fontWeight: '600' },
  resultBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resultText: { color: COLORS.text, fontSize: 11 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  testBtn: {
    backgroundColor: COLORS.accentDark,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  testBtnText: { color: COLORS.text, fontSize: 11, fontWeight: '700' },
  statusChips: { flex: 1 },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginRight: 6,
  },
  chipText: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600' },
});
