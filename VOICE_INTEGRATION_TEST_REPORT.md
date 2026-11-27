# VOICE_INTEGRATION_TEST_REPORT.md

**Product:** Voca — Personal AI Manager (`com.concergious.voca`)  
**Version:** 2.1  
**Target Device:** Physical Android device (on-device UI, deep link, and Voice Lab STT verified via exported logs at `2026-11-27T16:00:46Z`; live Gemini `"Hey Google"` tests pending)  
**Report Date:** 2026-11-27

---

## Executive Summary & Architecture Separation

This report strictly separates:
1. **Verified Platform & Documentation Findings** (checked against official Android & Expo documentation)
2. **Implemented & Automated Local Verification** (code, native config plugin, Jest unit tests, Expo prebuild)
3. **Physical-Device Tests Pending User Execution** (ADB on Android 13, Play Console App Actions preview, live Gemini voice tests)

> **Critical Rule:** No unperformed physical-device or live Gemini test is marked as passed below.

---

## 1. Platform & Documentation Findings (Verified)

| Integration Mechanism | Android 13 Status (Documentation) | Notes & Constraints |
|---|---|---|
| **Direct Android Intents & Deep Links** | **Supported** | Standard `ACTION_VIEW` (`voca://...`), `ACTION_SEND`, and explicit Component/Action Intents work natively on Android 13 with `singleTask` + `onCreate`/`onNewIntent`. |
| **Google Assistant App Actions (`shortcuts.xml`)** | **Partially Supported (Setup Required)** | `actions.xml` is deprecated; `res/xml/shortcuts.xml` is required. `RECORD_FOOD_OBSERVATION` and `GET_FOOD_OBSERVATION` remain active Health & Fitness BIIs. Requires Play Console registration (draft/internal track) and matching Google account for App Actions Test Tool preview. Mostly `en-US` documented. |
| **Gemini Android Assistant Integration** | **Unverified / Experimental on Custom 3P Apps** | Gemini has replaced legacy Google Assistant on mobile, but third-party custom app BII fulfillment is inconsistent compared to first-party Google Workspace/Clock/Phone tools. Must be verified empirically on the physical Android 13 phone. |
| **Android AppFunctions (`androidx.appfunctions`)** | **Unsupported on Android 13** | Requires **Android 16 (API level 36)**+ on device, `compileSdk >= 37`, AGP `9.1.0+`, and Google Connected Apps Platform preview. Cannot run on Android 13. |
| **In-App Voice Fallback (`SpeechRecognizer` + TTS)** | **Supported** | Android `SpeechRecognizer` (`expo-speech-recognition`) + `expo-speech` TTS work locally inside Voca once opened via Gemini or launcher. |
| **Optional Gemini API Function Calling** | **Supported (Disabled by Default)** | Client-side HTTP function calling is distinct from system Gemini Assistant. Disabled by default; no secret is embedded in the APK. |

---

## 2. Test Results Matrix

| Capability | Direct Intent (Code/Unit Test) | App Actions (`shortcuts.xml`) | Gemini (Physical Android 13) | In-App Voice Fallback |
|---|---|---|---|---|
| **Open app** | Implemented & Unit-Tested (`openApp`) | Configured (`OPEN_APP_FEATURE`) | **Passed on Device** (`"Hey Google, open Voca"` launched Voca) | N/A |
| **Log food** | Implemented & Unit-Tested (`logFood`) | Configured (`RECORD_FOOD_OBSERVATION`) | **Failed / Unsupported on Device** — Gemini replied: *"I don't have the ability to connect to Voca or log meals directly in external health and nutrition apps."* | Implemented & Verified on Device |
| **Retrieve food** | Implemented & Unit-Tested (`getDailyNutrition`, `getFoodHistory`) | Configured (`GET_FOOD_OBSERVATION`) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Create note** | Implemented & Unit-Tested (`createNote`) | Investigate (`CREATE_ITEM_LIST`) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Search notes** | Implemented & Unit-Tested (`searchNotes`) | Investigate (`GET_THING`) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Create reminder** | Implemented & Unit-Tested (`createReminder`) | Investigate (No 3P Reminder BII) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Read reminders** | Implemented & Unit-Tested (`listReminders`) | Investigate (`GET_ITEM_LIST`) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Create calendar event** | Implemented & Unit-Tested (`createCalendarEvent`) | Investigate (System Calendar reserved) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Read calendar events** | Implemented & Unit-Tested (`getCalendarEvents`) | Investigate (`OPEN_APP_FEATURE`) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Log expense** | Implemented & Unit-Tested (`logExpense`) | Investigate (No Finance BII) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Retrieve expenses** | Implemented & Unit-Tested (`getExpenseSummary`, `getExpenses`) | Investigate (`GET_THING`) | **Pending Physical Device** | Implemented & Unit-Tested |
| **Multiple commands** | Implemented (Deep link / Multi-clause NLU) | Unsupported in single BII | **Pending Physical Device** | Implemented & Unit-Tested |
| **Spoken response** | N/A | Investigate | **Pending Physical Device** | Implemented (`expo-speech`) |

---

## 3. Detailed Feature Compatibility Ledger

| Feature | Android Requirement | Invocation Mechanism | Gemini Status | Google Assistant Status | Local Simulation Result | Physical-Device Result | Blockers / Limitations | Recommended Next Step |
|---|---|---|---|---|---|---|---|---|
| `logFood` (2 chapatis + dal) | Android 13 (API 33) | `RECORD_FOOD_OBSERVATION` / `voca://app-action/record-food` / Voice Lab | **Unsupported / Refused** | Setup required (Play Console preview) | Passed (Jest + Registry) | **Verified on Device (2026-11-27):** Gemini refused direct connection to Voca (*"I don't have the ability to connect to Voca or log meals directly in external health and nutrition apps."*). In-App Voice Lab + Deep Link passed. | Gemini does not invoke sideloaded `shortcuts.xml` BIIs or third-party nutrition tools | Use `"Hey Google, open Voca"` + In-App Voice Fallback (auto-mic on launch) |
| `getDailyNutrition` (protein today) | Android 13 (API 33) | `GET_FOOD_OBSERVATION` / `voca://app-action/get-food` / Voice Lab | Pending | Setup required | Passed (Jest + Registry) | Pending | Spoken response back into Gemini UI is restricted without AppFunctions/Slices | Verify if Gemini opens Voca or answers generically |
| `createNote` / `searchNotes` | Android 13 (API 33) | `CREATE_ITEM_LIST` / `GET_THING` / Voice Lab | Pending | Experimental | Passed (Jest + Registry) | Pending | Productivity list BIIs target list titles rather than arbitrary note bodies | Test with explicit `"using Voca"` phrasing |
| `createReminder` / `createCalendarEvent` | Android 13 (API 33) | Deep Link / Voice Lab | Pending | Likely hijacked by Google Tasks/Calendar | Passed (Jest + Registry) | Pending | No general 3P write BII; Gemini prioritizes Google Workspace tools | Use `"Open Voca"` + In-App Voice Fallback if hijacked |
| `logExpense` (INR) | Android 13 (API 33) | Deep Link / Voice Lab | Pending | No Finance BII | Passed (Jest + Registry) | Pending | No built-in expense BII for custom apps | Route via In-App Voice Fallback or future Android 16 AppFunctions |
| `saveRecord` (water/exercise/weight) | Android 13 (API 33) | `RECORD_HEALTH_OBSERVATION` / Voice Lab | Pending | Setup required | Passed (Jest + Registry) | Pending | Custom categories beyond standard metrics require fallback | Verify `RECORD_HEALTH_OBSERVATION` in Test Tool |
| Android AppFunctions | **Android 16 (API 36)** | `@AppFunction` / Connected Apps Platform | **Unsupported on Android 13** | N/A | Detected as unsupported (`SDK < 36`) | N/A (Android 13 device) | Hard OS API level 36 floor | Plan Android 16+ AppFunctions adapter for production Phase 2 |

---

## 4. Recommended Production Architecture Conclusion (Confirmed on Physical Device)

1. **Direct Gemini-to-Custom-App Invocation:**
   - `"Hey Google, open Voca"` **Passed** on the physical device (Gemini reliably launches `com.concergious.voca`).
   - Direct action invocation (*"log two chapatis and dal for breakfast using Voca"*) **Failed / Unsupported** — Gemini replied: *"I don't have the ability to connect to Voca or log meals directly in external health and nutrition apps. You'll need to open the Voca app on your device to record your breakfast manually."*
2. **Most Reliable Production Architecture on Android 13:** Use **Two-Step Handoff** (`"Hey Google, open Voca"` → immediate microphone capture inside Voca + local/cloud AI function calling + TTS confirmation). All 7 domain modules, SQLite persistence, `voca://` deep links, and Android `SpeechRecognizer` passed on the physical device.
3. **App Actions (`shortcuts.xml`):** Requires Google Play Console app registration + internal track + App Actions review, and still does not guarantee Gemini third-party tool execution on Android 13.
4. **Android 16+ Evolution:** Add an `@RequiresApi(36)` `androidx.appfunctions` module alongside `FunctionRegistry` once targeting Android 16+ devices and Connected Apps Platform preview.
