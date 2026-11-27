# App Actions Developer Testing Guide — Voca (`com.concergious.voca`)

This guide covers Stage 4: validating `res/xml/shortcuts.xml` Built-In Intents (BIIs) through Google's official App Actions testing workflow.

---

## 1. Current Google App Actions Requirements (Verified)

1. **`actions.xml` is deprecated and removed.** All App Actions capabilities must be declared in `res/xml/shortcuts.xml` and linked from `MainActivity` via `<meta-data android:name="android.app.shortcuts" android:resource="@xml/shortcuts" />`.
2. **Supported BIIs included in Voca's `shortcuts.xml`:**
   - `actions.intent.RECORD_FOOD_OBSERVATION` (active Health & Fitness BII)
   - `actions.intent.GET_FOOD_OBSERVATION` (active Health & Fitness BII)
   - `actions.intent.OPEN_APP_FEATURE` (Common BII with inline shortcut bindings for `voice-lab`, `logs`, `capabilities`)
   - `actions.intent.GET_THING` (Common in-app search BII)
   - `actions.intent.CREATE_ITEM_LIST`, `actions.intent.GET_ITEM_LIST`, `actions.intent.UPDATE_ITEM_LIST` (Productivity BIIs)
   - `actions.intent.RECORD_HEALTH_OBSERVATION` (Health & Fitness BII)
3. **Domains without dedicated 3rd-party BIIs:**
   - Reminders, Calendar event creation, and Expense logging do **not** have general third-party write BIIs in App Actions (Google Assistant/Gemini handles system reminders and Google Calendar natively). Voca investigates whether Gemini falls back to `OPEN_APP_FEATURE` or refuses custom-app routing.

---

## 2. Google Play Console & Account Prerequisites

To test App Actions previews via Google Assistant / Gemini (beyond local ADB deep-link simulation):

1. **Google Play Console Registration:**
   - `com.concergious.voca` must be registered as an application in Google Play Console (a draft app or internal testing track upload is required; the APK/AAB does not need to be publicly released).
2. **App Actions Terms & Track:**
   - In Play Console: **Setup → Advanced settings → App Actions** (accept App Actions terms when available for your package).
   - Upload a signed `.aab` (`eas build --platform android --profile production`) to an **Internal testing** track so Google's backend indexes `shortcuts.xml` for authorized internal testers.
3. **Same Google Account Requirement:**
   - Sign in with the **exact same Google account** on:
     1. Google Play Console (with admin or internal tester permissions)
     2. Android Studio (Google Assistant plugin)
     3. The physical Android 13 test phone (Google App + Gemini App)
4. **Locale Restriction:**
   - Most Health & Fitness BIIs (`RECORD_FOOD_OBSERVATION`, `GET_FOOD_OBSERVATION`) are documented primarily for `en-US` in the App Actions Test Tool. Test both `en-US` and `en-IN` device assistant language settings and record any discrepancy.

---

## 3. Running Previews with the App Actions Test Tool

1. Generate the native Android directory locally if opening in Android Studio:
   ```bash
   npx expo prebuild --platform android
   ```
2. Open `android/` in Android Studio.
3. Install the **Google Assistant** plugin (`Settings → Plugins`).
4. Connect your Android 13 phone with `com.concergious.voca` installed.
5. Open **Tools → Google Assistant → App Actions Test Tool**.
6. Click **Create Preview** (requires the same Google account registered in Play Console for `com.concergious.voca`).
7. Select `actions.intent.RECORD_FOOD_OBSERVATION`, fill sample values:
   - `foodObservation.aboutFood.name`: `chapati`
   - `foodObservation.value.value`: `2`
   - `foodObservation.forMeal`: `https://schema.googleapis.com/MealTypeBreakfast`
8. Click **Run App Action** and check Voca's **Diagnostic Logs** tab to confirm whether Google Assistant / Gemini launches `voca://app-action/record-food?...`.

---

## 4. Important Distinction: Legacy Assistant vs. Gemini

Even when the App Actions Test Tool preview succeeds with legacy Google Assistant, **do not assume Gemini on Android 13 executes the same BII automatically** without testing with Gemini active as the default Digital Assistant app (*Settings → Apps → Default apps → Digital assistant app*). Record actual Gemini behavior in `VOICE_INTEGRATION_TEST_REPORT.md`.
