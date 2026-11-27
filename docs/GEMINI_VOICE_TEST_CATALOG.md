# Gemini Voice-Command Test Catalog — Voca (Physical Android 13 Device)

Use this checklist for **Stage 5 (Gemini Assistant)** and **Stage 6 (In-App Voice Fallback)** on your physical Android 13 device.
After each spoken test, inspect Voca's **Diagnostic Logs** tab and mark the result in the **Capabilities** tab.

---

## Pre-Test Device Checklist
- [ ] Android 13 device with `com.concergious.voca` installed (`preview` APK).
- [ ] Verify default assistant: *Settings → Apps → Default apps → Digital assistant app* is set to **Google** (with Gemini active inside the Google/Gemini app).
- [ ] Record Assistant language setting (`en-US` vs `en-IN`).
- [ ] Open Voca once, grant Microphone permission in **Voice Lab** if testing fallback, then test both open and closed states.

---

## Stage 5 — Direct Gemini Spoken Commands

### 1. App Launch & Recognition
1. `"Hey Google, open Voca."`
   - Check: Does Gemini recognize "Voca" or confuse it with another app/word? Does it launch `com.concergious.voca`?
2. `"Hey Google, open Voice Lab in Voca."`
   - Check: Does Gemini trigger `OPEN_APP_FEATURE` (`voca://app-action/open-feature?feature=voice-lab`)?
3. Test while Voca is **closed** (force-stopped) vs **in background** vs **phone locked**.

### 2. Food & Nutrition (`RECORD_FOOD_OBSERVATION` / `GET_FOOD_OBSERVATION`)
4. `"Hey Google, log two chapatis and dal for breakfast using Voca."`
   - Check: Does Gemini open Voca, or answer conversationally without invoking Voca? If it invokes Voca, did both `chapatis` (qty 2) and `dal` arrive in Diagnostic Logs?
5. `"Hey Google, log 2 chapatis for breakfast on Voca."` (single item phrasing)
6. `"Hey Google, add 10 grams of butter to my breakfast using Voca."`
7. `"Hey Google, ask Voca how much protein I consumed today."`
   - Check: Does Gemini invoke Voca, return a visual card, or speak a response?

### 3. Notes, Reminders, Calendar, Expenses, Records
8. `"Hey Google, create a note in Voca titled Meeting Notes saying test Android 13."`
9. `"Hey Google, search my notes for Gemini in Voca."`
10. `"Hey Google, remind me to take iron tablet at 9 PM using Voca."`
    - Check: Does Gemini hijack this into Google Tasks/Clock Reminders instead of Voca?
11. `"Hey Google, read my reminders in Voca."`
12. `"Hey Google, create a calendar event at 5 PM called Nutrition Review using Voca."`
13. `"Hey Google, log 250 rupees for groceries in Voca."`
14. `"Hey Google, how much did I spend today in Voca?"`
15. `"Hey Google, log 500 ml water in Voca."`

### 4. Advanced Voice Behavior (Module 8)
16. **Multi-action:** `"Hey Google, log 2 idlis for breakfast and remind me to stretch at 6 PM using Voca."`
17. **Hinglish / Indian terms:** `"Hey Google, nashte mein do chapati aur dal log karo using Voca."`
18. **Follow-up / correction:** Immediately follow up with `"Actually make that 3 chapatis."`

---

## Stage 6 — In-App Voice Fallback Tests (Voice Lab Tab)

When direct Gemini routing fails or answers without invoking Voca:
1. Say `"Hey Google, open Voca."`
2. Switch to **Voice Lab** → tap **Start Mic Fallback**.
3. Speak each sample command from the catalog (including Hinglish `"Nashte mein do chapati aur ek bowl dal log karo"` and `"Chai 20 rupaye expense"`).
4. Verify:
   - Recognized text appears accurately.
   - Parsed function & JSON parameters match expected schema.
   - Local SQLite store updates and **TTS** speaks the confirmation.
5. Export the full session from **Diagnostic Logs → Export JSON** and attach findings to `VOICE_INTEGRATION_TEST_REPORT.md`.
