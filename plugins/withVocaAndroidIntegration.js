const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withStringsXml,
  AndroidConfig,
} = require('expo/config-plugins');

const ANDROID_PACKAGE = 'com.concergious.voca';

const SHORTCUTS_XML = `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- 1. Food & Nutrition: Record food or nutrient observation -->
    <capability android:name="actions.intent.RECORD_FOOD_OBSERVATION">
        <intent android:action="android.intent.action.VIEW">
            <url-template android:value="voca://app-action/record-food{?food,nutrient,meal,value,unit,startTime}" />
            <parameter
                android:name="foodObservation.aboutFood.name"
                android:key="food" />
            <parameter
                android:name="foodObservation.aboutNutrient.name"
                android:key="nutrient" />
            <parameter
                android:name="foodObservation.forMeal"
                android:key="meal" />
            <parameter
                android:name="foodObservation.value.value"
                android:key="value" />
            <parameter
                android:name="foodObservation.value.unitText"
                android:key="unit" />
            <parameter
                android:name="foodObservation.startTime"
                android:key="startTime" />
        </intent>
    </capability>

    <!-- 2. Food & Nutrition: Retrieve food or nutrient observation -->
    <capability android:name="actions.intent.GET_FOOD_OBSERVATION">
        <intent android:action="android.intent.action.VIEW">
            <url-template android:value="voca://app-action/get-food{?nutrient,meal,startTime,endTime}" />
            <parameter
                android:name="foodObservation.aboutNutrient.name"
                android:key="nutrient" />
            <parameter
                android:name="foodObservation.forMeal"
                android:key="meal" />
            <parameter
                android:name="foodObservation.startTime"
                android:key="startTime" />
            <parameter
                android:name="foodObservation.endTime"
                android:key="endTime" />
        </intent>
    </capability>

    <!-- 3. App Control: Open specific feature / diagnostic view -->
    <capability android:name="actions.intent.OPEN_APP_FEATURE">
        <intent android:action="android.intent.action.VIEW">
            <url-template android:value="voca://app-action/open-feature{?feature}" />
            <parameter
                android:name="feature"
                android:key="feature" />
        </intent>
    </capability>

    <!-- 4. In-App Search: Query notes, food, reminders, calendar, expenses -->
    <capability android:name="actions.intent.GET_THING">
        <intent android:action="android.intent.action.VIEW">
            <url-template android:value="voca://app-action/search{?query}" />
            <parameter
                android:name="thing.name"
                android:key="query" />
        </intent>
    </capability>

    <!-- 5. Productivity Lists / Notes / Reminders -->
    <capability android:name="actions.intent.CREATE_ITEM_LIST">
        <intent android:action="android.intent.action.VIEW">
            <url-template android:value="voca://app-action/create-list{?name}" />
            <parameter
                android:name="itemList.name"
                android:key="name" />
        </intent>
    </capability>

    <capability android:name="actions.intent.GET_ITEM_LIST">
        <intent android:action="android.intent.action.VIEW">
            <url-template android:value="voca://app-action/get-list{?name}" />
            <parameter
                android:name="itemList.name"
                android:key="name" />
        </intent>
    </capability>

    <capability android:name="actions.intent.UPDATE_ITEM_LIST">
        <intent android:action="android.intent.action.VIEW">
            <url-template android:value="voca://app-action/update-list{?name,item}" />
            <parameter
                android:name="itemList.name"
                android:key="name" />
            <parameter
                android:name="itemList.itemListElement.name"
                android:key="item" />
        </intent>
    </capability>

    <!-- 6. Personal Health Records: Water, weight, vitals -->
    <capability android:name="actions.intent.RECORD_HEALTH_OBSERVATION">
        <intent android:action="android.intent.action.VIEW">
            <url-template android:value="voca://app-action/record-health{?metric,value,unit}" />
            <parameter
                android:name="healthObservation.aboutMetric.name"
                android:key="metric" />
            <parameter
                android:name="healthObservation.value.value"
                android:key="value" />
            <parameter
                android:name="healthObservation.value.unitText"
                android:key="unit" />
        </intent>
    </capability>

    <!-- Static Shortcuts / Inline Inventory for OPEN_APP_FEATURE -->
    <shortcut
        android:shortcutId="voca_voice_lab"
        android:enabled="true"
        android:icon="@mipmap/ic_launcher"
        android:shortcutShortLabel="@string/shortcut_voice_lab_short"
        android:shortcutLongLabel="@string/shortcut_voice_lab_long">
        <capability-binding android:key="actions.intent.OPEN_APP_FEATURE">
            <parameter-binding
                android:key="feature"
                android:value="voice-lab" />
        </capability-binding>
        <intent
            android:action="android.intent.action.VIEW"
            android:data="voca://app-action/open-feature?feature=voice-lab"
            android:targetPackage="${ANDROID_PACKAGE}"
            android:targetClass="${ANDROID_PACKAGE}.MainActivity" />
    </shortcut>

    <shortcut
        android:shortcutId="voca_diagnostics"
        android:enabled="true"
        android:icon="@mipmap/ic_launcher"
        android:shortcutShortLabel="@string/shortcut_diagnostics_short"
        android:shortcutLongLabel="@string/shortcut_diagnostics_long">
        <capability-binding android:key="actions.intent.OPEN_APP_FEATURE">
            <parameter-binding
                android:key="feature"
                android:value="logs" />
        </capability-binding>
        <intent
            android:action="android.intent.action.VIEW"
            android:data="voca://app-action/open-feature?feature=logs"
            android:targetPackage="${ANDROID_PACKAGE}"
            android:targetClass="${ANDROID_PACKAGE}.MainActivity" />
    </shortcut>

    <shortcut
        android:shortcutId="voca_capabilities"
        android:enabled="true"
        android:icon="@mipmap/ic_launcher"
        android:shortcutShortLabel="@string/shortcut_capabilities_short"
        android:shortcutLongLabel="@string/shortcut_capabilities_long">
        <capability-binding android:key="actions.intent.OPEN_APP_FEATURE">
            <parameter-binding
                android:key="feature"
                android:value="capabilities" />
        </capability-binding>
        <intent
            android:action="android.intent.action.VIEW"
            android:data="voca://app-action/open-feature?feature=capabilities"
            android:targetPackage="${ANDROID_PACKAGE}"
            android:targetClass="${ANDROID_PACKAGE}.MainActivity" />
    </shortcut>

</shortcuts>
`;

const SHORTCUT_STRINGS = [
  { name: 'shortcut_voice_lab_short', value: 'Voice Lab' },
  { name: 'shortcut_voice_lab_long', value: 'Open Voca Voice Lab' },
  { name: 'shortcut_diagnostics_short', value: 'Diagnostics' },
  { name: 'shortcut_diagnostics_long', value: 'Open Voca Diagnostic Logs' },
  { name: 'shortcut_capabilities_short', value: 'Capabilities' },
  { name: 'shortcut_capabilities_long', value: 'Open Voca Capabilities Matrix' },
];

function ensureIntentFilter(mainActivity, filterSpec) {
  mainActivity['intent-filter'] = mainActivity['intent-filter'] || [];
  const exists = mainActivity['intent-filter'].some((existing) => {
    const actions = (existing.action || []).map((a) => a.$?.['android:name']);
    const mimeTypes = (existing.data || []).map((d) => d.$?.['android:mimeType']);
    const schemes = (existing.data || []).map((d) => d.$?.['android:scheme']);
    return (
      actions.includes(filterSpec.action) &&
      (filterSpec.mimeType ? mimeTypes.includes(filterSpec.mimeType) : schemes.includes(filterSpec.scheme))
    );
  });

  if (!exists) {
    const entry = {
      action: [{ $: { 'android:name': filterSpec.action } }],
      category: filterSpec.categories.map((cat) => ({ $: { 'android:name': cat } })),
    };
    if (filterSpec.data) {
      entry.data = filterSpec.data.map((d) => ({ $: d }));
    }
    mainActivity['intent-filter'].push(entry);
  }
}

function withVocaShortcutsXml(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const xmlDir = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
      await fs.promises.mkdir(xmlDir, { recursive: true });
      await fs.promises.writeFile(path.join(xmlDir, 'shortcuts.xml'), SHORTCUTS_XML, 'utf8');
      return modConfig;
    },
  ]);
}

function withVocaShortcutStrings(config) {
  return withStringsXml(config, (modConfig) => {
    for (const item of SHORTCUT_STRINGS) {
      modConfig.modResults = AndroidConfig.Strings.setStringItem(
        [
          {
            $: { name: item.name, translatable: 'false' },
            _: item.value,
          },
        ],
        modConfig.modResults
      );
    }
    return modConfig;
  });
}

function withVocaManifest(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults;
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
    const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(manifest);

    // Ensure singleTask launchMode so warm/background intents route through onNewIntent
    mainActivity.$['android:launchMode'] = 'singleTask';
    mainActivity.$['android:exported'] = 'true';

    // Link res/xml/shortcuts.xml on MainActivity (Android App Actions & Launcher Shortcuts standard)
    mainActivity['meta-data'] = mainActivity['meta-data'] || [];
    const hasShortcutsMeta = mainActivity['meta-data'].some(
      (m) => m.$?.['android:name'] === 'android.app.shortcuts'
    );
    if (!hasShortcutsMeta) {
      mainActivity['meta-data'].push({
        $: {
          'android:name': 'android.app.shortcuts',
          'android:resource': '@xml/shortcuts',
        },
      });
    }

    // Ensure voca:// deep-link scheme intent filter
    ensureIntentFilter(mainActivity, {
      action: 'android.intent.action.VIEW',
      scheme: 'voca',
      categories: ['android.intent.category.DEFAULT', 'android.intent.category.BROWSABLE'],
      data: [{ 'android:scheme': 'voca' }],
    });

    // Allow receiving text via Android ACTION_SEND (for testing text sharing / assistant handoff)
    ensureIntentFilter(mainActivity, {
      action: 'android.intent.action.SEND',
      mimeType: 'text/plain',
      categories: ['android.intent.category.DEFAULT'],
      data: [{ 'android:mimeType': 'text/plain' }],
    });

    // Support standard SEARCH / VOICE_COMMAND / ASSIST handoff experiments
    ensureIntentFilter(mainActivity, {
      action: 'com.concergious.voca.ACTION_COMMAND',
      scheme: 'voca',
      categories: ['android.intent.category.DEFAULT'],
      data: [{ 'android:scheme': 'voca' }],
    });

    // Also add custom action without data requirement for explicit ADB testing
    mainActivity['intent-filter'] = mainActivity['intent-filter'] || [];
    const hasCustomCommandFilter = mainActivity['intent-filter'].some((f) =>
      (f.action || []).some((a) => a.$?.['android:name'] === 'com.concergious.voca.EXECUTE_COMMAND')
    );
    if (!hasCustomCommandFilter) {
      mainActivity['intent-filter'].push({
        action: [{ $: { 'android:name': 'com.concergious.voca.EXECUTE_COMMAND' } }],
        category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
      });
    }

    // Add <queries> for Google App / Assistant / TTS / Speech packages on Android 11+
    manifest.manifest.queries = manifest.manifest.queries || [];
    const existingPackages = new Set();
    for (const q of manifest.manifest.queries) {
      for (const p of q.package || []) {
        if (p.$?.['android:name']) existingPackages.add(p.$['android:name']);
      }
    }
    const queryPackagesToAdd = [
      'com.google.android.googlequicksearchbox',
      'com.google.android.apps.bard',
      'com.google.android.tts',
    ].filter((pkg) => !existingPackages.has(pkg));

    if (queryPackagesToAdd.length > 0) {
      manifest.manifest.queries.push({
        package: queryPackagesToAdd.map((pkg) => ({ $: { 'android:name': pkg } })),
      });
    }

    // Keep application allowBackup=false for security hygiene
    mainApplication.$['android:allowBackup'] = 'false';

    return modConfig;
  });
}

module.exports = function withVocaAndroidIntegration(config) {
  config = withVocaShortcutStrings(config);
  config = withVocaShortcutsXml(config);
  config = withVocaManifest(config);
  return config;
};
