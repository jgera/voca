# ADB Testing Guide — Voca (`com.concergious.voca`)

Use these commands over USB debugging (`adb devices`) to verify Stages 1 & 2 (Native Intent reception, buffering, deduplication, cold start, warm start, and background states) before testing voice.

---

## 1. Stage 1 — Install & Basic Launch

```bash
# Install the EAS preview APK
adb install -r voca-preview.apk

# Launch Voca normally
adb shell monkey -p com.concergious.voca -c android.intent.category.LAUNCHER 1
```

Verify on the **Dashboard** tab:
- `Package`: `com.concergious.voca`
- `Kotlin Intent Bridge`: `Connected`
- `shortcuts.xml Resource`: `Bundled (@xml/shortcuts)`

---

## 2. Stage 2 — Deep Link & Diagnostic Route (`voca://test`)

### Cold Start (Force-stop app first)
```bash
adb shell am force-stop com.concergious.voca
adb shell am start -a android.intent.action.VIEW -d "voca://test?text=ColdStartVerified" com.concergious.voca
```
Expected in **Diagnostic Logs**:
- `invocationSource`: `deep_link`
- `appState`: `cold_start`
- `executedFunction`: `echoParameter`
- `resultSummary`: `Received parameter text: "ColdStartVerified"`

### Warm Start / Background State (Press Home button first, do NOT force-stop)
```bash
adb shell input keyevent KEYCODE_HOME
adb shell am start -a android.intent.action.VIEW -d "voca://open?screen=logs" com.concergious.voca
```
Expected:
- Voca navigates directly to the **Logs** tab (`openDiagnosticScreen`), `appState`: `background` or `warm_start`.

---

## 3. App Actions URL-Template Simulation

Simulate the exact URI templates declared in `res/xml/shortcuts.xml`:

### `RECORD_FOOD_OBSERVATION`
```bash
adb shell am start -a android.intent.action.VIEW \
  -d "voca://app-action/record-food?food=chapati&value=2&unit=piece&meal=https%3A%2F%2Fschema.googleapis.com%2FMealTypeBreakfast" \
  com.concergious.voca
```
Expected:
- `invocationSource`: `app_action`
- `executedFunction`: `logFood`
- Logs 2 pieces of Chapati for breakfast with mock calories/protein.

### `GET_FOOD_OBSERVATION`
```bash
adb shell am start -a android.intent.action.VIEW \
  -d "voca://app-action/get-food?nutrient=Protein" \
  com.concergious.voca
```
Expected:
- `executedFunction`: `getDailyNutrition`
- Displays and (if TTS enabled) speaks today's mock protein total.

### `RECORD_HEALTH_OBSERVATION`
```bash
adb shell am start -a android.intent.action.VIEW \
  -d "voca://app-action/record-health?metric=water&value=500&unit=ml" \
  com.concergious.voca
```

---

## 4. Explicit Intent & Extras Testing

### Explicit Function Invocation
```bash
adb shell am start -n com.concergious.voca/.MainActivity \
  -a com.concergious.voca.EXECUTE_COMMAND \
  --es fn "createNote" \
  --es title "ADB Test Note" \
  --es content "Delivered via explicit Intent extra"
```

### Natural-Language Command Extra
```bash
adb shell am start -n com.concergious.voca/.MainActivity \
  -a com.concergious.voca.EXECUTE_COMMAND \
  --es command "Log 10 grams of butter for breakfast"
```

### Share Intent (`ACTION_SEND`)
```bash
adb shell am start -n com.concergious.voca/.MainActivity \
  -a android.intent.action.SEND \
  -t "text/plain" \
  --es android.intent.extra.TEXT "Log 150 rupees for lunch thali"
```

---

## 5. Duplicate Intent Guard Test

Fire the exact same command twice within 1 second:
```bash
adb shell am start -a android.intent.action.VIEW -d "voca://test?text=DupCheck" com.concergious.voca && \
adb shell am start -a android.intent.action.VIEW -d "voca://test?text=DupCheck" com.concergious.voca
```
Expected in **Diagnostic Logs**:
- First entry executes `echoParameter`.
- Second entry shows `DUPLICATE INTENT IGNORED` without executing twice.

---

## 6. Parameter Validation & Security Guard Test

Attempt unconfirmed destructive call via URI:
```bash
adb shell am start -a android.intent.action.VIEW \
  -d "voca://invoke?fn=deleteFoodEntry&id=food_seed_1&confirm=true" \
  com.concergious.voca
```
Expected:
- `intentParser` strips `confirm=true` on URI-triggered `delete*` calls; `FunctionRegistry` blocks deletion with `Confirmation required`.
