import type { MealType, ParsedCommand } from '../types/voca';

const SPOKEN_NUMBERS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  ek: 1,
  two: 2,
  do: 2,
  three: 3,
  teen: 3,
  four: 4,
  char: 4,
  chaar: 4,
  five: 5,
  paanch: 5,
  panch: 5,
  six: 6,
  chhe: 6,
  seven: 7,
  saat: 7,
  eight: 8,
  aath: 8,
  nine: 9,
  nau: 9,
  ten: 10,
  das: 10,
  fifteen: 15,
  pandrah: 15,
  twenty: 20,
  bees: 20,
  thirty: 30,
  tees: 30,
  forty: 40,
  fifty: 50,
  pachas: 50,
  hundred: 100,
  sau: 100,
  'one hundred': 100,
  'one hundred fifty': 150,
  'two hundred': 200,
  'two hundred fifty': 250,
  'five hundred': 500,
  half: 0.5,
  aadha: 0.5,
};

const KNOWN_UNITS = ['grams', 'gram', 'g', 'kg', 'ml', 'l', 'liters', 'liter', 'cup', 'cups', 'bowl', 'bowls', 'piece', 'pieces', 'plate', 'plates', 'tsp', 'tbsp'];

function replaceSpokenNumbers(input: string): string {
  let text = input.toLowerCase();
  const multiWordKeys = Object.keys(SPOKEN_NUMBERS)
    .filter((k) => k.includes(' '))
    .sort((a, b) => b.length - a.length);
  for (const k of multiWordKeys) {
    text = text.replace(new RegExp(`\\b${k}\\b`, 'gi'), String(SPOKEN_NUMBERS[k]));
  }
  const singleKeys = Object.keys(SPOKEN_NUMBERS)
    .filter((k) => !k.includes(' ') && k !== 'a' && k !== 'an' && k !== 'do')
    .sort((a, b) => b.length - a.length);
  for (const k of singleKeys) {
    text = text.replace(new RegExp(`\\b${k}\\b`, 'gi'), String(SPOKEN_NUMBERS[k]));
  }
  // Context-safe Hindi "do" (2) when followed by a noun/unit
  text = text.replace(/\bdo\s+(?=(?:chapati|chapatis|roti|rotis|idli|idlis|dosa|paratha|egg|eggs|cup|cups|bowl|bowls|glass|glasses|banana|apple))/gi, '2 ');
  // Common English STT homophone: "log to chapatis" / "to eggs" -> "2 ..." when followed by plural food/unit
  text = text.replace(/\b(?:to|too)\s+(?=(?:chapatis|rotis|phulkas|idlis|dosas|parathas|eggs|apples|bananas|bowls|cups|plates|glasses)\b)/gi, '2 ');
  text = text.replace(/\b(?:a|an)\s+(?=(?:cup|bowl|plate|glass|chapati|roti|idli|dosa|paratha|note|reminder|meeting))/gi, '1 ');
  return text;
}

function detectMealType(text: string): MealType {
  const lower = text.toLowerCase();
  if (/\b(breakfast|nashta|nashte|morning meal)\b/.test(lower)) return 'breakfast';
  if (/\b(lunch|dopahar)\b/.test(lower)) return 'lunch';
  if (/\b(dinner|supper|raat)\b/.test(lower)) return 'dinner';
  if (/\b(snack|evening)\b/.test(lower)) return 'snack';
  return 'breakfast';
}

function extractTimeExpression(text: string): string | undefined {
  const m24 = text.match(/\b(\d{1,2}):(\d{2})\b/);
  if (m24) {
    const h = Number(m24[1]);
    const min = Number(m24[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    }
  }
  const m12 = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)\b/i);
  if (m12) {
    let h = Number(m12[1]);
    const min = Number(m12[2] || '0');
    const meridiem = m12[3].toLowerCase();
    if (meridiem === 'pm' && h < 12) h += 12;
    if (meridiem === 'am' && h === 12) h = 0;
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    }
  }
  return undefined;
}

function parseFoodSegment(segment: string): { foodName: string; quantity: number; unit?: string } | null {
  let clean = segment
    .replace(/[.!?]+$/g, '')
    .replace(/\b(log|add|record|track|ate|eat|had|have|karo|mein|me|for|to|my|using|with|voca|please|hey google|ok google)\b/gi, ' ')
    .replace(/\b(breakfast|lunch|dinner|snack|nashta|nashte)\b/gi, ' ')
    .replace(/[.!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return null;

  const qtyUnitFood = clean.match(
    new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*(${KNOWN_UNITS.join('|')})?(?:\\s+of)?\\s+(.+)$`, 'i')
  );
  if (qtyUnitFood) {
    const quantity = Number(qtyUnitFood[1]);
    const unit = qtyUnitFood[2]?.toLowerCase();
    const foodName = qtyUnitFood[3].trim();
    if (foodName) return { foodName, quantity, unit };
  }

  return { foodName: clean, quantity: 1 };
}

function parseSingleClause(rawClause: string): ParsedCommand {
  const trimmed = rawClause.trim();
  const normalized = replaceSpokenNumbers(trimmed)
    .replace(/^(?:hey|ok)\s+google,?\s*/i, '')
    .trim();

  // Check explicitly unsupported OS/device commands so we report honestly
  if (/\b(send whatsapp|send sms|call\s+\w+|make a phone call|turn on flashlight|set alarm on clock|play spotify)\b/i.test(normalized)) {
    return {
      functionName: 'unsupported',
      params: { rawCommand: trimmed },
      confidence: 0.9,
      parserSource: 'local_nlu',
      unsupportedReason: 'External system actions (calls, SMS, third-party apps, hardware toggles) are outside Voca local functions.',
      rawText: trimmed,
    };
  }

  // Diagnostic navigation
  if (/\b(open|show|go to)\s+(diagnostic|logs|capabilities|voice lab|settings|dashboard)\b/i.test(normalized)) {
    let screen = 'dashboard';
    if (/logs|diagnostic/i.test(normalized)) screen = 'logs';
    else if (/capabilit/i.test(normalized)) screen = 'capabilities';
    else if (/voice/i.test(normalized)) screen = 'voice_lab';
    else if (/setting/i.test(normalized)) screen = 'settings';
    return {
      functionName: 'openDiagnosticScreen',
      params: { screen },
      confidence: 0.9,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  // Follow-up / correction pattern: "actually make that 3 chapatis" or "change butter to 15 grams"
  const correctionMatch = normalized.match(/(?:actually|make that|change|update)\s+(?:(\w+)\s+to\s+)?(\d+(?:\.\d+)?)\s*(grams|gram|g|pieces|piece|bowls|bowl|cups|cup)?\s*(.*)/i);
  if (correctionMatch && /\b(chapati|chapatis|roti|dal|butter|idli|dosa|paneer|poha|paratha|curd|rice|chai|egg|make that)\b/i.test(normalized)) {
    const qty = Number(correctionMatch[2]);
    const unit = correctionMatch[3]?.toLowerCase();
    const foodName = (correctionMatch[1] || correctionMatch[4] || '').trim() || undefined;
    return {
      functionName: 'updateFoodEntry',
      params: { foodName, quantity: qty, unit },
      confidence: 0.85,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  // Nutrition query (English + Hinglish): "how much protein did I consume today" / "aaj kitna protein liya"
  if (/\b(how much|kitna|kitni|total|check|show)\b.*\b(protein|calories|kcal|carbs|carbohydrates|fat|nutrition)\b/i.test(normalized)) {
    let nutrient = 'calories';
    if (/protein/i.test(normalized)) nutrient = 'protein';
    else if (/carb/i.test(normalized)) nutrient = 'carbs';
    else if (/fat/i.test(normalized)) nutrient = 'fat';
    return {
      functionName: 'getDailyNutrition',
      params: { nutrient },
      confidence: 0.92,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  // Food history query
  if (/\b(food history|what did i eat|show food|breakfast history|kya khaya)\b/i.test(normalized)) {
    const hasMeal = /\b(breakfast|lunch|dinner|snack|nashta)\b/i.test(normalized);
    return {
      functionName: 'getFoodHistory',
      params: hasMeal ? { mealType: detectMealType(normalized) } : {},
      confidence: 0.88,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  // Personal records: water / exercise / weight
  const waterMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(ml|l|liter|liters|glass|glasses|cup|cups)?\s*(?:of\s+)?(?:water|paani|pani)/i);
  if (waterMatch) {
    return {
      functionName: 'saveRecord',
      params: {
        type: 'water',
        data: { amount: Number(waterMatch[1]), unit: waterMatch[2] || 'ml' },
      },
      confidence: 0.92,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  const weightMatch = normalized.match(/\b(?:weight|wazan)\b.*?(\d+(?:\.\d+)?)\s*(kg|kgs|lbs|lb)?/i);
  if (weightMatch) {
    return {
      functionName: 'saveRecord',
      params: {
        type: 'weight',
        data: { value: Number(weightMatch[1]), unit: weightMatch[2] || 'kg' },
      },
      confidence: 0.9,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  if (/\b(exercise|workout|walked|ran|running|yoga|cycling)\b/i.test(normalized)) {
    const minsMatch = normalized.match(/(\d+)\s*(?:min|mins|minutes)/i);
    return {
      functionName: 'saveRecord',
      params: {
        type: 'exercise',
        data: { activity: trimmed, durationMinutes: minsMatch ? Number(minsMatch[1]) : 30 },
      },
      confidence: 0.85,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  // Expenses (INR / rupees / rupaye / expense / spent)
  if (/\b(expense|spent|spend|rupees|rupee|rupaye|rs\.?|inr|kharch)\b/i.test(normalized)) {
    if (/\b(summary|total|how much did i spend|kitna kharch)\b/i.test(normalized)) {
      return {
        functionName: 'getExpenseSummary',
        params: {},
        confidence: 0.9,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
    if (/\b(list|show|get)\s+expenses\b/i.test(normalized)) {
      return {
        functionName: 'getExpenses',
        params: {},
        confidence: 0.88,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
    const amtMatch = normalized.match(/(\d+(?:\.\d+)?)/);
    if (amtMatch) {
      const amount = Number(amtMatch[1]);
      const desc = normalized
        .replace(amtMatch[0], '')
        .replace(/\b(log|add|record|expense|spent|spend|rupees|rupee|rupaye|rs\.?|inr|for|on|in|using|voca|karo)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return {
        functionName: 'logExpense',
        params: {
          amount,
          currency: 'INR',
          category: /chai|food|lunch|dinner|breakfast|coffee|snack|grocer/i.test(normalized) ? 'Food & Groceries' : 'General',
          description: desc || 'Voice expense',
        },
        confidence: 0.9,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
  }

  // Notes
  if (/\b(note|notes)\b/i.test(normalized)) {
    if (/\b(search|find)\b/i.test(normalized)) {
      const query = normalized.replace(/.*\b(?:search|find)\s+(?:notes?\s+(?:for|about)?\s*)?/i, '').trim();
      return {
        functionName: 'searchNotes',
        params: { query },
        confidence: 0.88,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
    if (/\b(read|open|show)\b/i.test(normalized)) {
      const title = normalized.replace(/.*\b(?:read|open|show)\s+(?:note\s+)?/i, '').trim();
      return {
        functionName: 'readNote',
        params: { title: title || undefined },
        confidence: 0.85,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
    const titledMatch = normalized.match(/titled\s+(.+?)\s+(?:saying|with|content)\s+(.+)/i);
    if (titledMatch) {
      return {
        functionName: 'createNote',
        params: { title: titledMatch[1].trim(), content: titledMatch[2].trim() },
        confidence: 0.92,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
    const content = normalized.replace(/^.*?\bnotes?\b(?:\s+(?:saying|that|:))?\s*/i, '').trim();
    return {
      functionName: 'createNote',
      params: { title: 'Voice Note', content: content || trimmed },
      confidence: 0.85,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  // Reminders
  if (/\b(remind|reminder|reminders)\b/i.test(normalized)) {
    if (/\b(list|show|read|what are my)\b/i.test(normalized)) {
      return {
        functionName: 'listReminders',
        params: { includeCompleted: false },
        confidence: 0.9,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
    if (/\b(complete|done|finish|mark)\b/i.test(normalized)) {
      const title = normalized.replace(/\b(complete|done|finish|mark|reminder|as|completed)\b/gi, ' ').replace(/\s+/g, ' ').trim();
      return {
        functionName: 'completeReminder',
        params: { title: title || undefined },
        confidence: 0.85,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
    const dueTime = extractTimeExpression(normalized);
    const title = normalized
      .replace(/\b(remind me to|create reminder|add reminder|set reminder|to|at \d{1,2}(?::\d{2})?\s*(?:am|pm|baje)?|using voca|in voca)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      functionName: 'createReminder',
      params: { title: title || trimmed, dueTime },
      confidence: 0.88,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  // Calendar
  if (/\b(calendar|event|meeting|schedule|appointment)\b/i.test(normalized)) {
    if (/\b(get|show|list|what|check)\b/i.test(normalized)) {
      return {
        functionName: 'getCalendarEvents',
        params: {},
        confidence: 0.88,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
    const startTime = extractTimeExpression(normalized) ?? '10:00';
    const durMatch = normalized.match(/(\d+)\s*(?:min|minutes|hour|hours)/i);
    let durationMinutes = 30;
    if (durMatch) {
      durationMinutes = /hour/i.test(durMatch[0]) ? Number(durMatch[1]) * 60 : Number(durMatch[1]);
    }
    const title = normalized
      .replace(/\b(schedule|create|add|calendar event|meeting|event|at \d{1,2}(?::\d{2})?\s*(?:am|pm|baje)?|using voca|in voca|karo|kal|subah)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      functionName: 'createCalendarEvent',
      params: { title: title || 'Scheduled Meeting', startTime, durationMinutes },
      confidence: 0.86,
      parserSource: 'local_nlu',
      rawText: trimmed,
    };
  }

  // Food logging (supports multi-item with "and" / "aur" / ",")
  if (
    /\b(log|add|ate|eat|had|breakfast|lunch|dinner|snack|nashta|nashte|chapati|chapatis|roti|dal|butter|idli|dosa|paneer|poha|paratha|curd|rice|chai|egg|chicken)\b/i.test(
      normalized
    )
  ) {
    const mealType = detectMealType(normalized);
    const stripped = normalized
      .replace(/[.!?]+$/g, '')
      .replace(/^(?:hey google|ok google)?\s*(?:please\s+)?(?:log|add|record|i ate|i had)\s+/i, '')
      .replace(/\b(?:for|to my|in my|mein)\s+(?:breakfast|lunch|dinner|snack|nashta|nashte)\b/gi, '')
      .replace(/\b(?:using|with|in)\s+voca\b/gi, '')
      .replace(/\b(?:log karo|add karo)\b/gi, '')
      .replace(/[.!?]+$/g, '')
      .trim();

    const rawSegments = stripped.split(/\s*(?:,|\band\b|\baur\b)\s*/i).filter(Boolean);
    const items = rawSegments
      .map(parseFoodSegment)
      .filter((x): x is { foodName: string; quantity: number; unit?: string } => x !== null && x.foodName.length > 0);

    if (items.length > 0) {
      return {
        functionName: 'logFood',
        params: { items, mealType },
        confidence: 0.9,
        parserSource: 'local_nlu',
        rawText: trimmed,
      };
    }
  }

  return {
    functionName: 'echoParameter',
    params: { text: trimmed },
    confidence: 0.4,
    parserSource: 'local_nlu',
    rawText: trimmed,
  };
}

/**
 * Parses single or multi-action voice commands into structured FunctionRegistry calls.
 */
export function parseVoiceCommand(rawText: string): ParsedCommand[] {
  const cleaned = rawText.trim();
  if (!cleaned) return [];

  // Split multi-action commands when separated by explicit action conjunctions
  // e.g. "Log 2 idlis for breakfast and remind me to stretch at 6 PM"
  const multiActionSplit = cleaned.split(
    /\s+(?:and then|and also|then|;)\s+|\s+and\s+(?=(?:remind|schedule|create|log|add|save|search|check|show|list)\b)/i
  );

  if (multiActionSplit.length > 1) {
    return multiActionSplit.map((part) => parseSingleClause(part));
  }

  return [parseSingleClause(cleaned)];
}
