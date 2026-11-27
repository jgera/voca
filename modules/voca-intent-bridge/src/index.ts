import { EventSubscription, requireOptionalNativeModule } from 'expo-modules-core';
import type { NativeIntentPayload } from '../../../src/types/voca';

export interface NativeEnvironmentInfo {
  nativeBridgeAvailable: boolean;
  androidRelease: string;
  androidSdkInt: number;
  manufacturer: string;
  model: string;
  packageName: string;
  versionName: string;
  versionCode: number;
  shortcutsXmlPresent: boolean;
  googleAppInstalled: boolean;
  geminiAppInstalled: boolean;
  appFunctionsPlatformSupported: boolean;
}

interface VocaIntentBridgeNative {
  consumeBufferedIntents(): NativeIntentPayload[];
  getLastIntent(): NativeIntentPayload | null;
  getEnvironmentInfo(): NativeEnvironmentInfo;
  addListener(eventName: 'onVocaIntent', listener: (payload: NativeIntentPayload) => void): EventSubscription;
}

const nativeBridge = requireOptionalNativeModule<VocaIntentBridgeNative>('VocaIntentBridge');

export function isNativeIntentBridgeAvailable(): boolean {
  return nativeBridge !== null;
}

export function consumeBufferedIntents(): NativeIntentPayload[] {
  if (!nativeBridge) return [];
  try {
    return nativeBridge.consumeBufferedIntents() ?? [];
  } catch {
    return [];
  }
}

export function getLastNativeIntent(): NativeIntentPayload | null {
  if (!nativeBridge) return null;
  try {
    return nativeBridge.getLastIntent() ?? null;
  } catch {
    return null;
  }
}

export function getNativeEnvironmentInfo(): NativeEnvironmentInfo {
  if (!nativeBridge) {
    return {
      nativeBridgeAvailable: false,
      androidRelease: 'Unavailable (JS-only runtime)',
      androidSdkInt: 0,
      manufacturer: 'Unknown',
      model: 'Unknown',
      packageName: 'com.concergious.voca',
      versionName: '1.0.0',
      versionCode: 1,
      shortcutsXmlPresent: false,
      googleAppInstalled: false,
      geminiAppInstalled: false,
      appFunctionsPlatformSupported: false,
    };
  }
  try {
    return nativeBridge.getEnvironmentInfo();
  } catch {
    return {
      nativeBridgeAvailable: false,
      androidRelease: 'Error querying native environment',
      androidSdkInt: 0,
      manufacturer: 'Unknown',
      model: 'Unknown',
      packageName: 'com.concergious.voca',
      versionName: '1.0.0',
      versionCode: 1,
      shortcutsXmlPresent: false,
      googleAppInstalled: false,
      geminiAppInstalled: false,
      appFunctionsPlatformSupported: false,
    };
  }
}

export function subscribeToNativeIntents(
  listener: (payload: NativeIntentPayload) => void
): EventSubscription | null {
  if (!nativeBridge) return null;
  return nativeBridge.addListener('onVocaIntent', listener);
}
