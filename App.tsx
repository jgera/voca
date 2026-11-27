import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  consumeBufferedIntents,
  getLastNativeIntent,
  getNativeEnvironmentInfo,
  subscribeToNativeIntents,
} from './modules/voca-intent-bridge/src';
import { FunctionRegistry } from './src/registry/functionRegistry';
import { CapabilitiesScreen } from './src/screens/CapabilitiesScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { LogsScreen } from './src/screens/LogsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { VoiceLabScreen } from './src/screens/VoiceLabScreen';
import { CommandDispatcher } from './src/services/commandDispatcher';
import { SqlitePersistenceDriver, VocaStore } from './src/storage/vocaStore';
import { COLORS } from './src/theme/colors';
import type { NativeIntentPayload, TabKey } from './src/types/voca';

const TABS: Array<{ key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'dashboard', label: 'Dashboard', icon: 'pulse' },
  { key: 'capabilities', label: 'Capabilities', icon: 'grid' },
  { key: 'voice_lab', label: 'Voice Lab', icon: 'mic' },
  { key: 'logs', label: 'Logs', icon: 'list' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [autoStartNonce, setAutoStartNonce] = useState(0);
  const [ready, setReady] = useState(false);
  const [, setVersionTick] = useState(0);
  const [lastNativeIntent, setLastNativeIntent] = useState<NativeIntentPayload | null>(null);

  const envInfo = useMemo(() => getNativeEnvironmentInfo(), []);

  const { store, dispatcher } = useMemo(() => {
    const s = new VocaStore(new SqlitePersistenceDriver());
    const reg = new FunctionRegistry(s);
    const disp = new CommandDispatcher(s, reg, (text) => {
      try {
        Speech.stop();
        Speech.speak(text, { language: 'en-IN', rate: 1.0 });
      } catch {
        // Ignore TTS failure in headless/unsupported runtimes
      }
    });
    return { store: s, registry: reg, dispatcher: disp };
  }, []);

  useEffect(() => {
    const unsubStore = store.subscribe(() => setVersionTick((n) => n + 1));
    let linkSub: { remove: () => void } | null = null;
    let nativeSub: { remove: () => void } | null = null;

    (async () => {
      await store.init();
      setReady(true);

      // Attach native listener first, then drain buffered cold-start Intents
      nativeSub = subscribeToNativeIntents((payload) => {
        setLastNativeIntent(payload);
        dispatcher.dispatchNativeIntent(payload).catch(() => {});
      });

      const buffered = consumeBufferedIntents();
      for (const payload of buffered) {
        setLastNativeIntent(payload);
        await dispatcher.dispatchNativeIntent(payload);
      }

      const existingLast = getLastNativeIntent();
      if (existingLast) {
        setLastNativeIntent(existingLast);
      }

      // Fallback deep-link listener (deduplicated against native bridge)
      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) {
        await dispatcher.dispatchDeepLinkUrl(initialUrl, 'cold_start');
      }

      // If launched normally (no deep link overriding the screen) and Auto-Listen is enabled,
      // open Voice Lab and start listening immediately for hands-free "Hey Google, open Voca" flow.
      if (!initialUrl && buffered.length === 0 && store.getSnapshot().settings.autoListenOnLaunch) {
        setActiveTab('voice_lab');
        setAutoStartNonce((n) => n + 1);
      }

      linkSub = Linking.addEventListener('url', (event) => {
        if (event.url) {
          dispatcher.dispatchDeepLinkUrl(event.url, 'warm_start').catch(() => {});
        }
      });
    })();

    return () => {
      unsubStore();
      nativeSub?.remove();
      linkSub?.remove();
    };
  }, [dispatcher, store]);

  // Keep navigation callback wired to React state
  useEffect(() => {
    // Re-bind via CommandDispatcher's registry reference
    (dispatcher as unknown as { registry: FunctionRegistry }).registry.setNavigationHandler(
      (tab: TabKey) => setActiveTab(tab)
    );
  }, [dispatcher]);

  const snapshot = store.getSnapshot();

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <View style={styles.topBar}>
          <Text style={styles.brand}>VOCA</Text>
          <Text style={styles.brandSub}>Personal AI Manager · Integration MVP</Text>
        </View>

        {!ready ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={COLORS.accent} />
            <Text style={styles.loadingText}>Initializing Voca SQLite Store...</Text>
          </View>
        ) : (
          <View style={styles.body}>
            {activeTab === 'dashboard' && (
              <DashboardScreen
                snapshot={snapshot}
                envInfo={envInfo}
                lastNativeIntent={lastNativeIntent}
                onSimulateDeepLink={(url) => {
                  dispatcher.dispatchDeepLinkUrl(url, 'foreground').catch(() => {});
                }}
                onRunPrimaryTest={() => {
                  dispatcher
                    .dispatchVoiceText(
                      'Hey Google, log two chapatis and dal for breakfast using Voca.',
                      'manual_ui'
                    )
                    .catch(() => {});
                }}
                onNavigateTab={setActiveTab}
              />
            )}
            {activeTab === 'capabilities' && (
              <CapabilitiesScreen
                snapshot={snapshot}
                onTestCapability={(cap) => {
                  dispatcher
                    .dispatchDirectFunction(cap.functionName, cap.sampleParams, 'manual_ui')
                    .catch(() => {});
                }}
                onSetStatus={(capId, status) => {
                  store.updateCapabilityState(capId, status, `Marked "${status}" manually`).catch(() => {});
                }}
              />
            )}
            {activeTab === 'voice_lab' && (
              <VoiceLabScreen
                autoStartNonce={autoStartNonce}
                onRunVoiceText={(text) => dispatcher.dispatchVoiceText(text, 'in_app_voice')}
              />
            )}
            {activeTab === 'logs' && (
              <LogsScreen
                logs={snapshot.logs}
                onClearLogs={() => {
                  store.clearLogs().catch(() => {});
                }}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsScreen
                settings={snapshot.settings}
                envInfo={envInfo}
                onUpdateSettings={(patch) => {
                  store.updateSettings(patch).catch(() => {});
                }}
                onResetMockRecords={() => {
                  store.resetMockRecords().catch(() => {});
                }}
                onClearLogs={() => {
                  store.clearLogs().catch(() => {});
                }}
              />
            )}
          </View>
        )}

        <View style={styles.tabBar}>
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={styles.tabItem}
                onPress={() => setActiveTab(t.key)}
              >
                <Ionicons
                  name={t.icon}
                  size={20}
                  color={active ? COLORS.accent : COLORS.textMuted}
                />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brand: { color: COLORS.accent, fontSize: 16, fontWeight: '900', letterSpacing: 1.5 },
  brandSub: { color: COLORS.textMuted, fontSize: 11 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { color: COLORS.textMuted, fontSize: 13 },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 6,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 4 },
  tabLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600' },
  tabLabelActive: { color: COLORS.accent, fontWeight: '800' },
});
