import type { NativeIntentPayload, ParsedCommand } from '../types/voca';

function safeDecode(val: string | null | undefined): string {
  if (!val) return '';
  try {
    return decodeURIComponent(val.replace(/\+/g, ' ')).trim();
  } catch {
    return val.trim();
  }
}

function parseQueryParams(uri: string): Record<string, string> {
  const qIndex = uri.indexOf('?');
  if (qIndex === -1) return {};
  const query = uri.slice(qIndex + 1).split('#')[0];
  const params: Record<string, string> = {};
  for (const pair of query.split('&')) {
    if (!pair) continue;
    const eq = pair.indexOf('=');
    if (eq === -1) {
      params[safeDecode(pair)] = 'true';
    } else {
      const k = safeDecode(pair.slice(0, eq));
      const v = safeDecode(pair.slice(eq + 1));
      if (k) params[k] = v;
    }
  }
  return params;
}

function mapSchemaMealUrl(rawMeal: string | undefined): string {
  if (!rawMeal) return 'breakfast';
  const lower = rawMeal.toLowerCase();
  if (lower.includes('lunch')) return 'lunch';
  if (lower.includes('dinner')) return 'dinner';
  if (lower.includes('snack')) return 'snack';
  return 'breakfast';
}

export function parseDeepLinkUri(uri: string): ParsedCommand | null {
  if (!uri || typeof uri !== 'string') return null;
  const trimmed = uri.trim();
  if (!trimmed.toLowerCase().startsWith('voca://')) {
    return null;
  }

  const withoutScheme = trimmed.slice('voca://'.length);
  const pathPart = withoutScheme.split('?')[0].split('#')[0].replace(/\/+$/, '').toLowerCase();
  const q = parseQueryParams(trimmed);

  // Diagnostic test route: voca://test or voca://test?text=...
  if (pathPart === 'test' || pathPart === '') {
    if (q.text || q.message) {
      return {
        functionName: 'echoParameter',
        params: { text: q.text || q.message },
        confidence: 1,
        parserSource: 'intent_uri',
        rawText: trimmed,
      };
    }
    return {
      functionName: 'openApp',
      params: { tab: q.tab || 'dashboard' },
      confidence: 1,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  // Diagnostic screen open: voca://open?screen=logs
  if (pathPart === 'open' || pathPart === 'app-action/open-feature') {
    return {
      functionName: 'openDiagnosticScreen',
      params: { screen: q.screen || q.feature || q.tab || 'dashboard' },
      confidence: 1,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  // App Actions: RECORD_FOOD_OBSERVATION -> voca://app-action/record-food
  if (pathPart === 'app-action/record-food' || pathPart === 'log-food') {
    const food = q.food || q.foodName || q.nutrient || '';
    const quantity = q.value ? Number(q.value) : q.qty ? Number(q.qty) : 1;
    return {
      functionName: 'logFood',
      params: {
        foodName: food,
        quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
        unit: q.unit || undefined,
        mealType: mapSchemaMealUrl(q.meal || q.mealType),
        loggedAt: q.startTime || undefined,
      },
      confidence: 0.95,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  // App Actions: GET_FOOD_OBSERVATION -> voca://app-action/get-food
  if (pathPart === 'app-action/get-food' || pathPart === 'get-food') {
    return {
      functionName: 'getDailyNutrition',
      params: {
        nutrient: q.nutrient || 'protein',
        mealType: q.meal ? mapSchemaMealUrl(q.meal) : undefined,
        date: q.startTime ? q.startTime.slice(0, 10) : undefined,
      },
      confidence: 0.95,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  // App Actions: GET_THING -> voca://app-action/search
  if (pathPart === 'app-action/search') {
    return {
      functionName: 'searchNotes',
      params: { query: q.query || '' },
      confidence: 0.9,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  // App Actions: CREATE_ITEM_LIST / GET_ITEM_LIST / UPDATE_ITEM_LIST
  if (pathPart === 'app-action/create-list') {
    return {
      functionName: 'createNote',
      params: { title: q.name || 'Assistant List', content: q.item || `Created via App Action: ${q.name || 'List'}` },
      confidence: 0.85,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  if (pathPart === 'app-action/get-list') {
    return {
      functionName: 'searchNotes',
      params: { query: q.name || '' },
      confidence: 0.85,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  if (pathPart === 'app-action/update-list') {
    return {
      functionName: 'updateNote',
      params: { title: q.name || 'Grocery Checklist', content: q.item || '' },
      confidence: 0.85,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  // App Actions: RECORD_HEALTH_OBSERVATION -> voca://app-action/record-health
  if (pathPart === 'app-action/record-health') {
    return {
      functionName: 'saveRecord',
      params: {
        type: q.metric || 'health',
        data: { value: q.value ? Number(q.value) : null, unit: q.unit || null },
      },
      confidence: 0.9,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  // Generic invoke route: voca://invoke?fn=createReminder&title=Call+Mom&dueTime=18:00
  if (pathPart === 'invoke' && q.fn) {
    const { fn, ...rest } = q;
    // Block direct destructive invocations from unverified URI intents unless explicitly confirmed
    const params: Record<string, unknown> = { ...rest };
    if (fn.toLowerCase().startsWith('delete')) {
      params.confirm = false;
    }
    return {
      functionName: fn,
      params,
      confidence: 0.95,
      parserSource: 'intent_uri',
      rawText: trimmed,
    };
  }

  return {
    functionName: 'echoParameter',
    params: { text: `Unhandled deep link route: ${trimmed}` },
    confidence: 0.5,
    parserSource: 'intent_uri',
    rawText: trimmed,
  };
}

export function extractCommandFromIntent(
  payload: NativeIntentPayload,
  parseNaturalText: (text: string) => ParsedCommand[]
): ParsedCommand[] {
  // 1. URI takes priority (deep link or App Actions <url-template>)
  if (payload.dataUri) {
    const parsed = parseDeepLinkUri(payload.dataUri);
    if (parsed) return [parsed];
  }

  // 2. Explicit Intent extras (e.g. adb shell am start -a com.concergious.voca.EXECUTE_COMMAND --es fn logFood --es food chapati)
  const extras = payload.extras || {};
  const explicitFn = typeof extras.fn === 'string' ? extras.fn.trim() : typeof extras.functionName === 'string' ? extras.functionName.trim() : null;
  if (explicitFn) {
    const sanitizedParams: Record<string, unknown> = { ...extras };
    delete sanitizedParams.fn;
    delete sanitizedParams.functionName;
    if (explicitFn.toLowerCase().startsWith('delete')) {
      sanitizedParams.confirm = false;
    }
    return [
      {
        functionName: explicitFn,
        params: sanitizedParams,
        confidence: 1,
        parserSource: 'intent_extras',
        rawText: JSON.stringify(extras),
      },
    ];
  }

  // 3. Free-text Intent extras (ACTION_SEND EXTRA_TEXT or custom "command" / "text" / "query")
  const textExtra =
    (typeof extras.command === 'string' && extras.command) ||
    (typeof extras.text === 'string' && extras.text) ||
    (typeof extras['android.intent.extra.TEXT'] === 'string' && extras['android.intent.extra.TEXT']) ||
    (typeof extras.query === 'string' && extras.query) ||
    null;

  if (textExtra) {
    if (extras.echoOnly === true) {
      return [
        {
          functionName: 'echoParameter',
          params: { text: textExtra },
          confidence: 1,
          parserSource: 'intent_extras',
          rawText: textExtra,
        },
      ];
    }
    return parseNaturalText(textExtra);
  }

  return [
    {
      functionName: 'openApp',
      params: { tab: 'dashboard' },
      confidence: 0.7,
      parserSource: 'intent_extras',
      rawText: payload.action || 'LAUNCH',
    },
  ];
}
