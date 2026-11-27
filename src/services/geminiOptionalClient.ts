import type { AppSettings, ParsedCommand } from '../types/voca';

const GEMINI_FUNCTION_DECLARATIONS = [
  {
    name: 'logFood',
    description: 'Log one or more food items for a meal.',
    parameters: {
      type: 'OBJECT',
      properties: {
        mealType: { type: 'STRING', enum: ['breakfast', 'lunch', 'dinner', 'snack'] },
        items: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              foodName: { type: 'STRING' },
              quantity: { type: 'NUMBER' },
              unit: { type: 'STRING' },
            },
            required: ['foodName', 'quantity'],
          },
        },
      },
      required: ['items'],
    },
  },
  {
    name: 'getDailyNutrition',
    description: 'Retrieve daily calorie and macro nutrition summary.',
    parameters: {
      type: 'OBJECT',
      properties: {
        nutrient: { type: 'STRING' },
        mealType: { type: 'STRING' },
      },
    },
  },
  {
    name: 'createNote',
    description: 'Create a local note.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        content: { type: 'STRING' },
      },
      required: ['content'],
    },
  },
  {
    name: 'createReminder',
    description: 'Create a local reminder.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        dueTime: { type: 'STRING' },
      },
      required: ['title'],
    },
  },
  {
    name: 'logExpense',
    description: 'Log a personal expense in INR or another currency.',
    parameters: {
      type: 'OBJECT',
      properties: {
        amount: { type: 'NUMBER' },
        currency: { type: 'STRING' },
        category: { type: 'STRING' },
        description: { type: 'STRING' },
      },
      required: ['amount', 'description'],
    },
  },
  {
    name: 'saveRecord',
    description: 'Save a generic personal record such as water, exercise, or weight.',
    parameters: {
      type: 'OBJECT',
      properties: {
        type: { type: 'STRING' },
        data: { type: 'OBJECT' },
      },
      required: ['type', 'data'],
    },
  },
];

/**
 * Optional, disabled-by-default Gemini API function calling client.
 * Distinct from Gemini Android Assistant system integration!
 * Never embeds any production API key in the APK.
 */
export async function parseWithOptionalGeminiApi(
  transcript: string,
  settings: AppSettings
): Promise<ParsedCommand[] | null> {
  if (settings.aiProcessingMode !== 'gemini_api_optional') {
    return null;
  }

  const proxyUrl = settings.geminiProxyUrl.trim();
  const apiKey = settings.geminiApiKey.trim();

  if (!proxyUrl && !apiKey) {
    throw new Error(
      'Optional Gemini API mode is enabled, but neither a secure proxy URL nor a local test API key is configured.'
    );
  }

  const endpoint = proxyUrl
    ? proxyUrl
    : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Map this personal-assistant command to Voca function call(s): "${transcript}"`,
            },
          ],
        },
      ],
      tools: [{ functionDeclarations: GEMINI_FUNCTION_DECLARATIONS }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API HTTP ${response.status}: ${errText.slice(0, 200)}`);
  }

  const json = await response.json();
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  const calls: ParsedCommand[] = [];

  for (const part of parts) {
    if (part?.functionCall?.name) {
      calls.push({
        functionName: part.functionCall.name,
        params: (part.functionCall.args as Record<string, unknown>) ?? {},
        confidence: 0.95,
        parserSource: 'gemini_api',
        rawText: transcript,
      });
    }
  }

  return calls.length > 0 ? calls : null;
}
