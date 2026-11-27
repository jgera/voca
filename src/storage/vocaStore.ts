import type {
  AppSettings,
  CalendarEventEntry,
  CapabilityRuntimeState,
  CompatibilityStatus,
  DiagnosticLogEntry,
  ExpenseEntry,
  FoodEntry,
  NoteEntry,
  PersonalRecordEntry,
  ReminderEntry,
} from '../types/voca';

export interface VocaSnapshot {
  foods: FoodEntry[];
  notes: NoteEntry[];
  reminders: ReminderEntry[];
  calendarEvents: CalendarEventEntry[];
  expenses: ExpenseEntry[];
  personalRecords: PersonalRecordEntry[];
  logs: DiagnosticLogEntry[];
  capabilityStates: Record<string, CapabilityRuntimeState>;
  settings: AppSettings;
}

export const DEFAULT_SETTINGS: AppSettings = {
  spokenFeedbackEnabled: true,
  autoListenOnLaunch: true,
  aiProcessingMode: 'local_rules',
  geminiApiKey: '',
  geminiProxyUrl: '',
  confirmDestructiveActions: true,
};

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createSeedSnapshot(): VocaSnapshot {
  const today = todayIsoDate();
  const nowIso = new Date().toISOString();

  return {
    foods: [
      {
        id: 'food_seed_1',
        foodName: 'Poha',
        quantity: 1,
        unit: 'bowl',
        mealType: 'breakfast',
        calories: 250,
        proteinGrams: 5.0,
        carbsGrams: 45.0,
        fatGrams: 5.5,
        loggedAt: `${today}T08:15:00.000Z`,
        notes: 'Mock test entry',
        isMockData: true,
      },
      {
        id: 'food_seed_2',
        foodName: 'Masala Chai',
        quantity: 1,
        unit: 'cup',
        mealType: 'breakfast',
        calories: 75,
        proteinGrams: 2.2,
        carbsGrams: 10.5,
        fatGrams: 2.5,
        loggedAt: `${today}T08:25:00.000Z`,
        notes: 'Mock test entry',
        isMockData: true,
      },
    ],
    notes: [
      {
        id: 'note_seed_1',
        title: 'Grocery Checklist',
        content: 'Whole wheat atta, toor dal, fresh paneer, ginger, coriander.',
        tags: ['groceries', 'mock'],
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'note_seed_2',
        title: 'Gemini Voice Test Ideas',
        content: 'Test cold-start App Actions, Indian food nouns, and Hindi-English code switching.',
        tags: ['testing', 'voice'],
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    reminders: [
      {
        id: 'rem_seed_1',
        title: 'Test App Actions with ADB deep link',
        dueDate: today,
        dueTime: '18:00',
        completed: false,
        priority: 'high',
        createdAt: nowIso,
      },
      {
        id: 'rem_seed_2',
        title: 'Drink 500ml water after lunch',
        dueDate: today,
        dueTime: '14:00',
        completed: false,
        priority: 'normal',
        createdAt: nowIso,
      },
    ],
    calendarEvents: [
      {
        id: 'cal_seed_1',
        title: 'Voca Android 13 Voice Evaluation',
        date: today,
        startTime: '19:00',
        durationMinutes: 45,
        location: 'Test Bench',
        notes: 'Mock calendar event for local testing',
        createdAt: nowIso,
      },
    ],
    expenses: [
      {
        id: 'exp_seed_1',
        amount: 60,
        currency: 'INR',
        category: 'Food & Drink',
        description: 'Morning chai and poha (mock)',
        spentAt: `${today}T08:30:00.000Z`,
      },
      {
        id: 'exp_seed_2',
        amount: 240,
        currency: 'INR',
        category: 'Groceries',
        description: 'Vegetables and paneer (mock)',
        spentAt: `${today}T11:15:00.000Z`,
      },
    ],
    personalRecords: [
      {
        id: 'rec_seed_1',
        recordType: 'water',
        data: { amount: 500, unit: 'ml', note: 'Morning hydration (mock)' },
        recordedAt: `${today}T07:45:00.000Z`,
      },
      {
        id: 'rec_seed_2',
        recordType: 'weight',
        data: { value: 72.4, unit: 'kg', note: 'Morning baseline (mock)' },
        recordedAt: `${today}T07:30:00.000Z`,
      },
    ],
    logs: [],
    capabilityStates: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export interface VocaPersistenceDriver {
  load(): Promise<VocaSnapshot | null>;
  save(snapshot: VocaSnapshot): Promise<void>;
}

/**
 * In-memory persistence driver (used in unit tests and non-SQLite environments).
 */
export class MemoryPersistenceDriver implements VocaPersistenceDriver {
  private data: VocaSnapshot | null = null;
  async load(): Promise<VocaSnapshot | null> {
    return this.data ? JSON.parse(JSON.stringify(this.data)) : null;
  }
  async save(snapshot: VocaSnapshot): Promise<void> {
    this.data = JSON.parse(JSON.stringify(snapshot));
  }
}

/**
 * SQLite-backed persistence driver using expo-sqlite (lazy-required so Node/Jest tests work cleanly).
 */
export class SqlitePersistenceDriver implements VocaPersistenceDriver {
  private dbPromise: Promise<any> | null = null;

  private async getDb() {
    if (!this.dbPromise) {
      this.dbPromise = (async () => {
        const SQLite = await import('expo-sqlite');
        const db = await SQLite.openDatabaseAsync('voca_mvp.db');
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS voca_kv (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
        `);
        return db;
      })();
    }
    return this.dbPromise;
  }

  async load(): Promise<VocaSnapshot | null> {
    try {
      const db = await this.getDb();
      const row = await db.getFirstAsync('SELECT value FROM voca_kv WHERE key = ?;', ['snapshot_v1']);
      if (!row?.value) return null;
      return JSON.parse(row.value) as VocaSnapshot;
    } catch {
      return null;
    }
  }

  async save(snapshot: VocaSnapshot): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      `INSERT INTO voca_kv (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
      ['snapshot_v1', JSON.stringify(snapshot), new Date().toISOString()]
    );
  }
}

export class VocaStore {
  private snapshot: VocaSnapshot;
  private driver: VocaPersistenceDriver;
  private listeners = new Set<() => void>();
  private initialized = false;

  constructor(driver?: VocaPersistenceDriver, initial?: VocaSnapshot) {
    this.driver = driver ?? new MemoryPersistenceDriver();
    this.snapshot = initial ?? createSeedSnapshot();
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    const loaded = await this.driver.load();
    if (loaded) {
      this.snapshot = {
        ...createSeedSnapshot(),
        ...loaded,
        settings: { ...DEFAULT_SETTINGS, ...(loaded.settings || {}) },
      };
    } else {
      await this.driver.save(this.snapshot);
    }
    this.initialized = true;
    this.emit();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  private async persist() {
    await this.driver.save(this.snapshot);
    this.emit();
  }

  getSnapshot(): VocaSnapshot {
    return this.snapshot;
  }

  async mutate(updater: (draft: VocaSnapshot) => void): Promise<void> {
    updater(this.snapshot);
    await this.persist();
  }

  async appendLog(entry: DiagnosticLogEntry): Promise<void> {
    this.snapshot.logs = [entry, ...this.snapshot.logs].slice(0, 250);
    await this.persist();
  }

  async clearLogs(): Promise<void> {
    this.snapshot.logs = [];
    await this.persist();
  }

  async resetMockRecords(): Promise<void> {
    const preservedLogs = this.snapshot.logs;
    const preservedSettings = this.snapshot.settings;
    const preservedCapStates = this.snapshot.capabilityStates;
    this.snapshot = {
      ...createSeedSnapshot(),
      logs: preservedLogs,
      settings: preservedSettings,
      capabilityStates: preservedCapStates,
    };
    await this.persist();
  }

  async updateCapabilityState(
    capabilityId: string,
    status: CompatibilityStatus,
    lastResult: string | null
  ): Promise<void> {
    this.snapshot.capabilityStates[capabilityId] = {
      status,
      lastResult,
      lastTestedAt: new Date().toISOString(),
    };
    await this.persist();
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<void> {
    this.snapshot.settings = { ...this.snapshot.settings, ...patch };
    await this.persist();
  }
}
