export type CompatibilityStatus =
  | 'Not tested'
  | 'Passed'
  | 'Failed'
  | 'Unsupported'
  | 'Setup required'
  | 'Inconclusive';

export type InvocationSource =
  | 'direct_intent'
  | 'deep_link'
  | 'app_action'
  | 'gemini_assistant'
  | 'in_app_voice'
  | 'manual_ui'
  | 'gemini_api_optional';

export type AppLifecycleState = 'cold_start' | 'warm_start' | 'foreground' | 'background' | 'unknown';

export type TabKey = 'dashboard' | 'capabilities' | 'voice_lab' | 'logs' | 'settings';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface NativeIntentPayload {
  intentId: string;
  action: string | null;
  dataUri: string | null;
  extras: Record<string, string | number | boolean | null>;
  categories: string[];
  flags: number;
  receivedAt: string;
  launchMode: 'initial' | 'new_intent';
  appStateAtReceipt: AppLifecycleState;
  duplicate: boolean;
  sourceHint: InvocationSource;
}

export interface FunctionResult<T = unknown> {
  ok: boolean;
  functionName: string;
  summary: string;
  spokenText: string;
  data?: T;
  error?: string;
  isMockData: true;
  requiresConfirmation?: boolean;
  executedAt: string;
}

export interface FoodEntry {
  id: string;
  foodName: string;
  quantity: number;
  unit: string;
  mealType: MealType;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  loggedAt: string;
  notes?: string;
  isMockData: true;
}

export interface NoteEntry {
  id: string;
  title: string;
  content: string;
  tags: string[];
  updatedAt: string;
  createdAt: string;
}

export interface ReminderEntry {
  id: string;
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  completed: boolean;
  priority: 'low' | 'normal' | 'high';
  createdAt: string;
}

export interface CalendarEventEntry {
  id: string;
  title: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  location?: string;
  notes?: string;
  createdAt: string;
}

export interface ExpenseEntry {
  id: string;
  amount: number;
  currency: string;
  category: string;
  description: string;
  spentAt: string;
}

export interface PersonalRecordEntry {
  id: string;
  recordType: string;
  data: Record<string, unknown>;
  recordedAt: string;
}

export interface DiagnosticLogEntry {
  id: string;
  timestamp: string;
  intentAction: string | null;
  intentExtras: Record<string, unknown> | null;
  dataUri: string | null;
  invocationSource: InvocationSource;
  sourceVerifiable: boolean;
  recognizedText: string | null;
  parsedFunction: string | null;
  parsedParameters: Record<string, unknown> | null;
  resultSummary: string | null;
  error: string | null;
  appState: AppLifecycleState;
  duplicateIgnored?: boolean;
}

export interface CapabilityDefinition {
  id: string;
  moduleName: string;
  functionName: string;
  inputRequirements: string;
  invocationMechanism: string;
  sampleParams: Record<string, unknown>;
  defaultStatus: CompatibilityStatus;
}

export interface CapabilityRuntimeState {
  status: CompatibilityStatus;
  lastResult: string | null;
  lastTestedAt: string | null;
}

export interface AppSettings {
  spokenFeedbackEnabled: boolean;
  autoListenOnLaunch: boolean;
  aiProcessingMode: 'local_rules' | 'gemini_api_optional';
  geminiApiKey: string;
  geminiProxyUrl: string;
  confirmDestructiveActions: boolean;
}

export interface ParsedCommand {
  functionName: string;
  params: Record<string, unknown>;
  confidence: number;
  parserSource: 'intent_uri' | 'intent_extras' | 'local_nlu' | 'gemini_api';
  unsupportedReason?: string;
  rawText: string;
}
