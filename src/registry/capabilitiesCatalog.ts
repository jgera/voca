import type { CapabilityDefinition } from '../types/voca';

export interface MatrixRow {
  capability: string;
  directIntent: string;
  appActions: string;
  gemini: string;
  inAppVoice: string;
  functionName?: string;
}

export const CAPABILITY_CATALOG: CapabilityDefinition[] = [
  // Module 1: Application Control
  {
    id: 'cap_open_app',
    moduleName: 'Module 1 — App Control',
    functionName: 'openApp',
    inputRequirements: 'Optional tab ("dashboard" | "capabilities" | "voice_lab" | "logs" | "settings")',
    invocationMechanism: 'Launcher Intent / voca://test / OPEN_APP_FEATURE',
    sampleParams: { tab: 'dashboard' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_open_diag',
    moduleName: 'Module 1 — App Control',
    functionName: 'openDiagnosticScreen',
    inputRequirements: 'screen: TabKey',
    invocationMechanism: 'Deep link voca://open?screen=logs / OPEN_APP_FEATURE',
    sampleParams: { screen: 'logs' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_echo_param',
    moduleName: 'Module 1 — App Control',
    functionName: 'echoParameter',
    inputRequirements: 'text: non-empty string',
    invocationMechanism: 'Explicit Intent extra / voca://test?text=hello',
    sampleParams: { text: 'Android 13 Intent Bridge Verified' },
    defaultStatus: 'Not tested',
  },

  // Module 2: Food & Nutrition
  {
    id: 'cap_log_food',
    moduleName: 'Module 2 — Food & Nutrition',
    functionName: 'logFood',
    inputRequirements: 'foodName (or items[]), quantity (>0), unit, mealType',
    invocationMechanism: 'RECORD_FOOD_OBSERVATION / Deep Link / In-App Voice',
    sampleParams: {
      items: [
        { foodName: 'chapati', quantity: 2, unit: 'piece' },
        { foodName: 'dal', quantity: 1, unit: 'bowl' },
      ],
      mealType: 'breakfast',
    },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_get_food_history',
    moduleName: 'Module 2 — Food & Nutrition',
    functionName: 'getFoodHistory',
    inputRequirements: 'Optional mealType, date (YYYY-MM-DD)',
    invocationMechanism: 'GET_FOOD_OBSERVATION / Deep Link / In-App Voice',
    sampleParams: { mealType: 'breakfast' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_get_daily_nutrition',
    moduleName: 'Module 2 — Food & Nutrition',
    functionName: 'getDailyNutrition',
    inputRequirements: 'Optional date, nutrient ("protein" | "calories" | "carbs" | "fat")',
    invocationMechanism: 'GET_FOOD_OBSERVATION / In-App Voice',
    sampleParams: { nutrient: 'protein' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_update_food',
    moduleName: 'Module 2 — Food & Nutrition',
    functionName: 'updateFoodEntry',
    inputRequirements: 'id (or foodName), quantity?, unit?, mealType?',
    invocationMechanism: 'Registry / In-App Voice Follow-up',
    sampleParams: { foodName: 'chapati', quantity: 3 },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_delete_food',
    moduleName: 'Module 2 — Food & Nutrition',
    functionName: 'deleteFoodEntry',
    inputRequirements: 'id, confirm: boolean',
    invocationMechanism: 'Registry (Confirmation guarded)',
    sampleParams: { id: 'food_seed_2', confirm: true },
    defaultStatus: 'Not tested',
  },

  // Module 3: Notes
  {
    id: 'cap_create_note',
    moduleName: 'Module 3 — Notes',
    functionName: 'createNote',
    inputRequirements: 'title, content, tags?',
    invocationMechanism: 'CREATE_ITEM_LIST (investigate) / Deep Link / In-App Voice',
    sampleParams: { title: 'Test Note', content: 'Verify Gemini note capture on Android 13.' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_search_notes',
    moduleName: 'Module 3 — Notes',
    functionName: 'searchNotes',
    inputRequirements: 'query: string',
    invocationMechanism: 'GET_THING / GET_ITEM_LIST / In-App Voice',
    sampleParams: { query: 'Gemini' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_read_note',
    moduleName: 'Module 3 — Notes',
    functionName: 'readNote',
    inputRequirements: 'id or title',
    invocationMechanism: 'GET_ITEM_LIST / In-App Voice',
    sampleParams: { title: 'Grocery Checklist' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_update_note',
    moduleName: 'Module 3 — Notes',
    functionName: 'updateNote',
    inputRequirements: 'id or title, content?, title?',
    invocationMechanism: 'UPDATE_ITEM_LIST (investigate) / In-App Voice',
    sampleParams: { title: 'Grocery Checklist', content: 'Added 10g butter and cardamom.' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_delete_note',
    moduleName: 'Module 3 — Notes',
    functionName: 'deleteNote',
    inputRequirements: 'id, confirm: boolean',
    invocationMechanism: 'Registry (Confirmation guarded)',
    sampleParams: { id: 'note_seed_2', confirm: false },
    defaultStatus: 'Not tested',
  },

  // Module 4: Reminders
  {
    id: 'cap_create_reminder',
    moduleName: 'Module 4 — Reminders',
    functionName: 'createReminder',
    inputRequirements: 'title, dueDate?, dueTime?, priority?',
    invocationMechanism: 'Deep Link / In-App Voice (No native 3rd-party BII)',
    sampleParams: { title: 'Take Vitamin D', dueTime: '20:00', priority: 'normal' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_list_reminders',
    moduleName: 'Module 4 — Reminders',
    functionName: 'listReminders',
    inputRequirements: 'Optional includeCompleted: boolean',
    invocationMechanism: 'GET_ITEM_LIST / In-App Voice',
    sampleParams: { includeCompleted: false },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_update_reminder',
    moduleName: 'Module 4 — Reminders',
    functionName: 'updateReminder',
    inputRequirements: 'id or title, dueDate?, dueTime?, priority?',
    invocationMechanism: 'Registry / In-App Voice',
    sampleParams: { title: 'Take Vitamin D', dueTime: '21:00' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_complete_reminder',
    moduleName: 'Module 4 — Reminders',
    functionName: 'completeReminder',
    inputRequirements: 'id or title',
    invocationMechanism: 'Registry / In-App Voice',
    sampleParams: { title: 'Drink 500ml water after lunch' },
    defaultStatus: 'Not tested',
  },

  // Module 5: Calendar
  {
    id: 'cap_create_event',
    moduleName: 'Module 5 — Calendar',
    functionName: 'createCalendarEvent',
    inputRequirements: 'title, date?, startTime?, durationMinutes?',
    invocationMechanism: 'Deep Link / In-App Voice (System Calendar BII reserved)',
    sampleParams: { title: 'Nutrition Review', startTime: '17:30', durationMinutes: 30 },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_get_events',
    moduleName: 'Module 5 — Calendar',
    functionName: 'getCalendarEvents',
    inputRequirements: 'Optional date, query',
    invocationMechanism: 'OPEN_APP_FEATURE / GET_THING / In-App Voice',
    sampleParams: {},
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_update_event',
    moduleName: 'Module 5 — Calendar',
    functionName: 'updateCalendarEvent',
    inputRequirements: 'id or title, startTime?, durationMinutes?',
    invocationMechanism: 'Registry / In-App Voice',
    sampleParams: { title: 'Voca Android 13 Voice Evaluation', durationMinutes: 60 },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_delete_event',
    moduleName: 'Module 5 — Calendar',
    functionName: 'deleteCalendarEvent',
    inputRequirements: 'id, confirm: boolean',
    invocationMechanism: 'Registry (Confirmation guarded)',
    sampleParams: { id: 'cal_seed_1', confirm: false },
    defaultStatus: 'Not tested',
  },

  // Module 6: Expenses
  {
    id: 'cap_log_expense',
    moduleName: 'Module 6 — Expenses',
    functionName: 'logExpense',
    inputRequirements: 'amount (>0), currency (default INR), category, description',
    invocationMechanism: 'Deep Link / In-App Voice (No Finance BII for Gemini)',
    sampleParams: { amount: 150, currency: 'INR', category: 'Food & Drink', description: 'Lunch thali' },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_get_expenses',
    moduleName: 'Module 6 — Expenses',
    functionName: 'getExpenses',
    inputRequirements: 'Optional category, date',
    invocationMechanism: 'GET_THING / In-App Voice',
    sampleParams: {},
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_get_expense_summary',
    moduleName: 'Module 6 — Expenses',
    functionName: 'getExpenseSummary',
    inputRequirements: 'Optional date',
    invocationMechanism: 'Deep Link / In-App Voice',
    sampleParams: {},
    defaultStatus: 'Not tested',
  },

  // Module 7: Personal Records
  {
    id: 'cap_save_record',
    moduleName: 'Module 7 — Personal Records',
    functionName: 'saveRecord',
    inputRequirements: 'type ("water" | "exercise" | "weight" | custom), data: object',
    invocationMechanism: 'RECORD_HEALTH_OBSERVATION / Deep Link / In-App Voice',
    sampleParams: { type: 'water', data: { amount: 300, unit: 'ml' } },
    defaultStatus: 'Not tested',
  },
  {
    id: 'cap_get_records',
    moduleName: 'Module 7 — Personal Records',
    functionName: 'getRecords',
    inputRequirements: 'Optional type',
    invocationMechanism: 'GET_THING / In-App Voice',
    sampleParams: { type: 'water' },
    defaultStatus: 'Not tested',
  },
];

export const VOICE_LAB_SAMPLE_COMMANDS: { category: string; command: string; notes: string }[] = [
  {
    category: 'Food (Primary Target)',
    command: 'Hey Google, log two chapatis and dal for breakfast using Voca.',
    notes: 'Tests RECORD_FOOD_OBSERVATION + multi-item extraction on Gemini.',
  },
  {
    category: 'Food Query',
    command: 'Hey Google, ask Voca how much protein I consumed today.',
    notes: 'Tests GET_FOOD_OBSERVATION + spoken/visual answer support.',
  },
  {
    category: 'Food Amendment',
    command: 'Hey Google, add 10 grams of butter to my breakfast using Voca.',
    notes: 'Tests unit extraction (grams) + meal association.',
  },
  {
    category: 'Notes',
    command: 'Hey Google, create a note in Voca titled Meeting Notes saying test Android 13.',
    notes: 'Tests whether Gemini forwards free-form text to Voca.',
  },
  {
    category: 'Reminders',
    command: 'Hey Google, remind me to take iron tablet at 9 PM using Voca.',
    notes: 'Verifies if Gemini hijacks system reminders instead of routing to Voca.',
  },
  {
    category: 'Expenses (INR)',
    command: 'Hey Google, log 250 rupees for groceries in Voca.',
    notes: 'Tests INR currency & custom domain routing.',
  },
  {
    category: 'Personal Records',
    command: 'Hey Google, log 500 ml water in Voca.',
    notes: 'Tests RECORD_HEALTH_OBSERVATION / generic personal records.',
  },
  {
    category: 'Hinglish / Indian Terms',
    command: 'Nashte mein do chapati aur ek bowl dal log karo.',
    notes: 'Use in Voca In-App Voice Lab to test Hindi-English local NLU fallback.',
  },
  {
    category: 'Multi-Action',
    command: 'Log 2 idlis for breakfast and remind me to stretch at 6 PM.',
    notes: 'Tests multi-action parsing in Voca local NLU.',
  },
];

export const TEST_MATRIX_TEMPLATE: MatrixRow[] = [
  { capability: 'Open app', directIntent: 'Implemented (ADB Test)', appActions: 'OPEN_APP_FEATURE', gemini: 'Pending Physical Device', inAppVoice: 'N/A', functionName: 'openApp' },
  { capability: 'Log food', directIntent: 'Implemented (ADB Test)', appActions: 'RECORD_FOOD_OBSERVATION', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'logFood' },
  { capability: 'Retrieve food', directIntent: 'Implemented (ADB Test)', appActions: 'GET_FOOD_OBSERVATION', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'getDailyNutrition' },
  { capability: 'Create note', directIntent: 'Implemented (ADB Test)', appActions: 'Investigate (CREATE_ITEM_LIST)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'createNote' },
  { capability: 'Search notes', directIntent: 'Implemented (ADB Test)', appActions: 'Investigate (GET_THING)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'searchNotes' },
  { capability: 'Create reminder', directIntent: 'Implemented (ADB Test)', appActions: 'Investigate (No 3P BII)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'createReminder' },
  { capability: 'Read reminders', directIntent: 'Implemented (ADB Test)', appActions: 'Investigate (GET_ITEM_LIST)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'listReminders' },
  { capability: 'Create calendar event', directIntent: 'Implemented (ADB Test)', appActions: 'Investigate (No 3P BII)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'createCalendarEvent' },
  { capability: 'Read calendar events', directIntent: 'Implemented (ADB Test)', appActions: 'Investigate (OPEN_APP_FEATURE)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'getCalendarEvents' },
  { capability: 'Log expense', directIntent: 'Implemented (ADB Test)', appActions: 'Investigate (No Finance BII)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'logExpense' },
  { capability: 'Retrieve expenses', directIntent: 'Implemented (ADB Test)', appActions: 'Investigate (GET_THING)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'getExpenseSummary' },
  { capability: 'Multiple commands', directIntent: 'Implemented (Deep Link)', appActions: 'Unsupported in single BII', gemini: 'Pending Physical Device', inAppVoice: 'Implemented', functionName: 'multiAction' },
  { capability: 'Spoken response', directIntent: 'N/A', appActions: 'Investigate (Slice/TTS)', gemini: 'Pending Physical Device', inAppVoice: 'Implemented (expo-speech)', functionName: 'tts' },
];
