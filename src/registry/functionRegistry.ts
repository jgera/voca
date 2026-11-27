import { estimateMockNutrition } from '../data/mockNutrition';
import { VocaStore } from '../storage/vocaStore';
import type {
  CalendarEventEntry,
  ExpenseEntry,
  FoodEntry,
  FunctionResult,
  MealType,
  NoteEntry,
  PersonalRecordEntry,
  ReminderEntry,
  TabKey,
} from '../types/voca';

export interface ExecutionContext {
  onNavigateTab?: (tab: TabKey) => void;
  lastCreatedFoodId?: string | null;
  lastEchoText?: string | null;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeMealType(raw: unknown): MealType {
  const s = String(raw || '').toLowerCase();
  if (s.includes('breakfast') || s.includes('nashta') || s.includes('nashte')) return 'breakfast';
  if (s.includes('lunch') || s.includes('dopahar')) return 'lunch';
  if (s.includes('dinner') || s.includes('raat')) return 'dinner';
  if (s.includes('snack') || s.includes('evening')) return 'snack';
  return 'breakfast';
}

function makeResult<T>(
  functionName: string,
  ok: boolean,
  summary: string,
  spokenText: string,
  data?: T,
  error?: string,
  requiresConfirmation?: boolean
): FunctionResult<T> {
  return {
    ok,
    functionName,
    summary,
    spokenText,
    data,
    error,
    isMockData: true,
    requiresConfirmation,
    executedAt: new Date().toISOString(),
  };
}

function asNonEmptyString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 500) : null;
}

function asPositiveNumber(val: unknown, fallback?: number): number | null {
  const n = typeof val === 'number' ? val : Number(val);
  if (Number.isFinite(n) && n > 0 && n <= 1000000) return n;
  return fallback ?? null;
}

function normalizeTab(raw: unknown): TabKey {
  const v = String(raw || '').toLowerCase().trim();
  if (v === 'capabilities' || v === 'matrix') return 'capabilities';
  if (v === 'voice_lab' || v === 'voice-lab' || v === 'voicelab' || v === 'voice') return 'voice_lab';
  if (v === 'logs' || v === 'diagnostics' || v === 'diagnostic_logs') return 'logs';
  if (v === 'settings') return 'settings';
  return 'dashboard';
}

export class FunctionRegistry {
  private lastFoodId: string | null = null;

  constructor(private store: VocaStore, private ctx: ExecutionContext = {}) {}

  setNavigationHandler(handler: (tab: TabKey) => void) {
    this.ctx.onNavigateTab = handler;
  }

  async execute(functionName: string, params: Record<string, unknown> = {}): Promise<FunctionResult> {
    switch (functionName) {
      // ── Module 1: Application Control ───────────────────────────────
      case 'openApp': {
        const tab = params.tab ? normalizeTab(params.tab) : 'dashboard';
        this.ctx.onNavigateTab?.(tab);
        return makeResult(
          'openApp',
          true,
          `Opened Voca on ${tab} tab.`,
          `Voca is open on ${tab}.`,
          { tab }
        );
      }

      case 'openDiagnosticScreen': {
        const tab = normalizeTab(params.screen ?? params.tab ?? 'logs');
        this.ctx.onNavigateTab?.(tab);
        return makeResult(
          'openDiagnosticScreen',
          true,
          `Navigated to diagnostic screen: ${tab}.`,
          `Opened ${tab} diagnostics.`,
          { screen: tab }
        );
      }

      case 'echoParameter': {
        const text = asNonEmptyString(params.text ?? params.message ?? params.query);
        if (!text) {
          return makeResult('echoParameter', false, 'Missing text parameter.', 'Please provide a text parameter.', undefined, 'Missing required parameter: text');
        }
        this.ctx.lastEchoText = text;
        return makeResult(
          'echoParameter',
          true,
          `Received parameter text: "${text}"`,
          `Received parameter: ${text}`,
          { text }
        );
      }

      case 'invokeFunction': {
        const targetFn = asNonEmptyString(params.functionName);
        if (!targetFn || targetFn === 'invokeFunction') {
          return makeResult('invokeFunction', false, 'Invalid target functionName.', 'Invalid function name.', undefined, 'Invalid target functionName');
        }
        const nestedParams =
          params.params && typeof params.params === 'object' && !Array.isArray(params.params)
            ? (params.params as Record<string, unknown>)
            : {};
        return this.execute(targetFn, nestedParams);
      }

      // ── Module 2: Food & Nutrition ──────────────────────────────────
      case 'logFood': {
        const rawItems = Array.isArray(params.items)
          ? params.items
          : [
              {
                foodName: params.foodName ?? params.food,
                quantity: params.quantity ?? params.value ?? 1,
                unit: params.unit,
              },
            ];

        const mealType = normalizeMealType(params.mealType ?? params.meal);
        const loggedAt = asNonEmptyString(params.loggedAt ?? params.startTime) ?? new Date().toISOString();
        const created: FoodEntry[] = [];

        for (const rawItem of rawItems) {
          if (!rawItem || typeof rawItem !== 'object') continue;
          const itemObj = rawItem as Record<string, unknown>;
          const foodName = asNonEmptyString(itemObj.foodName ?? itemObj.food);
          if (!foodName) continue;
          const quantity = asPositiveNumber(itemObj.quantity ?? itemObj.value, 1) ?? 1;
          const unit = asNonEmptyString(itemObj.unit) ?? undefined;
          const est = estimateMockNutrition(foodName, quantity, unit);

          const entry: FoodEntry = {
            id: makeId('food'),
            foodName: est.canonicalName,
            quantity,
            unit: est.resolvedUnit,
            mealType,
            calories: est.calories,
            proteinGrams: est.proteinGrams,
            carbsGrams: est.carbsGrams,
            fatGrams: est.fatGrams,
            loggedAt,
            notes: asNonEmptyString(params.notes) ?? 'Mock nutrition estimate',
            isMockData: true,
          };
          created.push(entry);
        }

        if (created.length === 0) {
          return makeResult(
            'logFood',
            false,
            'Could not log food: foodName is required.',
            'Please tell me which food item to log.',
            undefined,
            'Missing required parameter: foodName'
          );
        }

        await this.store.mutate((draft) => {
          draft.foods = [...created, ...draft.foods];
        });
        this.lastFoodId = created[0].id;

        const desc = created.map((c) => `${c.quantity} ${c.unit} ${c.foodName} (${c.calories} kcal)`).join(', ');
        return makeResult(
          'logFood',
          true,
          `[MOCK DATA] Logged ${desc} for ${mealType}.`,
          `Logged ${created.map((c) => `${c.quantity} ${c.unit} ${c.foodName}`).join(' and ')} for ${mealType}.`,
          { entries: created }
        );
      }

      case 'getFoodHistory': {
        const mealFilter = params.mealType || params.meal ? normalizeMealType(params.mealType ?? params.meal) : null;
        const dateFilter = asNonEmptyString(params.date ?? params.startTime)?.slice(0, 10) ?? null;
        const limit = asPositiveNumber(params.limit, 20) ?? 20;

        let items = this.store.getSnapshot().foods;
        if (mealFilter) {
          items = items.filter((f) => f.mealType === mealFilter);
        }
        if (dateFilter) {
          items = items.filter((f) => f.loggedAt.startsWith(dateFilter));
        }
        items = items.slice(0, limit);

        const summary =
          items.length === 0
            ? 'No food entries matched.'
            : `[MOCK DATA] Found ${items.length} food entries (${items.map((i) => `${i.quantity} ${i.unit} ${i.foodName}`).join('; ')}).`;
        const spoken =
          items.length === 0
            ? 'You have no matching food entries.'
            : `You logged ${items.slice(0, 4).map((i) => `${i.quantity} ${i.unit} ${i.foodName}`).join(', ')}.`;

        return makeResult('getFoodHistory', true, summary, spoken, { entries: items, count: items.length });
      }

      case 'getDailyNutrition': {
        const targetDate = asNonEmptyString(params.date ?? params.startTime)?.slice(0, 10) ?? todayDate();
        const mealFilter = params.mealType || params.meal ? normalizeMealType(params.mealType ?? params.meal) : null;
        const nutrient = asNonEmptyString(params.nutrient)?.toLowerCase() ?? null;

        let entries = this.store.getSnapshot().foods.filter((f) => f.loggedAt.startsWith(targetDate));
        if (mealFilter) {
          entries = entries.filter((f) => f.mealType === mealFilter);
        }

        const totals = entries.reduce(
          (acc, cur) => ({
            calories: Math.round(acc.calories + cur.calories),
            proteinGrams: Math.round((acc.proteinGrams + cur.proteinGrams) * 10) / 10,
            carbsGrams: Math.round((acc.carbsGrams + cur.carbsGrams) * 10) / 10,
            fatGrams: Math.round((acc.fatGrams + cur.fatGrams) * 10) / 10,
          }),
          { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 }
        );

        let spoken = `Today's mock nutrition total is ${totals.calories} calories and ${totals.proteinGrams} grams of protein across ${entries.length} items.`;
        if (nutrient?.includes('protein')) {
          spoken = `You consumed ${totals.proteinGrams} grams of protein today based on mock nutrition data.`;
        } else if (nutrient?.includes('calor')) {
          spoken = `You consumed ${totals.calories} calories today based on mock nutrition data.`;
        } else if (nutrient?.includes('carb')) {
          spoken = `You consumed ${totals.carbsGrams} grams of carbohydrates today.`;
        } else if (nutrient?.includes('fat')) {
          spoken = `You consumed ${totals.fatGrams} grams of fat today.`;
        }

        return makeResult(
          'getDailyNutrition',
          true,
          `[MOCK DATA] ${targetDate}: ${totals.calories} kcal | ${totals.proteinGrams}g protein | ${totals.carbsGrams}g carbs | ${totals.fatGrams}g fat (${entries.length} items).`,
          spoken,
          { date: targetDate, mealType: mealFilter, entryCount: entries.length, totals }
        );
      }

      case 'updateFoodEntry': {
        const targetId = asNonEmptyString(params.id) ?? this.lastFoodId;
        const targetName = asNonEmptyString(params.foodName)?.toLowerCase();
        const foods = this.store.getSnapshot().foods;
        const existing = foods.find(
          (f) => (targetId && f.id === targetId) || (targetName && f.foodName.toLowerCase().includes(targetName))
        );
        if (!existing) {
          return makeResult('updateFoodEntry', false, 'Matching food entry not found.', 'I could not find that food entry to update.', undefined, 'Food entry not found');
        }

        const nextQty = asPositiveNumber(params.quantity, existing.quantity) ?? existing.quantity;
        const nextUnit = asNonEmptyString(params.unit) ?? existing.unit;
        const nextMeal = params.mealType ? normalizeMealType(params.mealType) : existing.mealType;
        const est = estimateMockNutrition(existing.foodName, nextQty, nextUnit);

        const updated: FoodEntry = {
          ...existing,
          quantity: nextQty,
          unit: est.resolvedUnit,
          mealType: nextMeal,
          calories: est.calories,
          proteinGrams: est.proteinGrams,
          carbsGrams: est.carbsGrams,
          fatGrams: est.fatGrams,
        };

        await this.store.mutate((draft) => {
          draft.foods = draft.foods.map((f) => (f.id === existing.id ? updated : f));
        });

        return makeResult(
          'updateFoodEntry',
          true,
          `[MOCK DATA] Updated ${updated.foodName} to ${updated.quantity} ${updated.unit} (${updated.calories} kcal).`,
          `Updated ${updated.foodName} to ${updated.quantity} ${updated.unit}.`,
          { entry: updated }
        );
      }

      case 'deleteFoodEntry': {
        const id = asNonEmptyString(params.id);
        const confirmRequired = this.store.getSnapshot().settings.confirmDestructiveActions;
        if (confirmRequired && params.confirm !== true) {
          return makeResult(
            'deleteFoodEntry',
            false,
            'Confirmation required before deleting a food entry (pass confirm: true).',
            'Please confirm before deleting this food entry.',
            { id },
            'Confirmation required',
            true
          );
        }
        if (!id) {
          return makeResult('deleteFoodEntry', false, 'Missing food entry id.', 'Missing food entry ID.', undefined, 'Missing id');
        }
        const before = this.store.getSnapshot().foods.length;
        await this.store.mutate((draft) => {
          draft.foods = draft.foods.filter((f) => f.id !== id);
        });
        const removed = before !== this.store.getSnapshot().foods.length;
        return makeResult(
          'deleteFoodEntry',
          removed,
          removed ? `Deleted food entry ${id}.` : `Food entry ${id} not found.`,
          removed ? 'Food entry deleted.' : 'Food entry not found.',
          { id, removed },
          removed ? undefined : 'Not found'
        );
      }

      // ── Module 3: Notes ─────────────────────────────────────────────
      case 'createNote': {
        const title = asNonEmptyString(params.title) ?? 'Voice Note';
        const content = asNonEmptyString(params.content ?? params.text ?? params.body);
        if (!content) {
          return makeResult('createNote', false, 'Missing note content.', 'What should I write in the note?', undefined, 'Missing content');
        }
        const now = new Date().toISOString();
        const tags = Array.isArray(params.tags)
          ? params.tags.map((t) => String(t).trim()).filter(Boolean)
          : ['voice'];
        const note: NoteEntry = {
          id: makeId('note'),
          title,
          content,
          tags,
          createdAt: now,
          updatedAt: now,
        };
        await this.store.mutate((draft) => {
          draft.notes = [note, ...draft.notes];
        });
        return makeResult('createNote', true, `Created note "${note.title}".`, `Saved note ${note.title}.`, { note });
      }

      case 'searchNotes': {
        const query = asNonEmptyString(params.query)?.toLowerCase() ?? '';
        const notes = this.store.getSnapshot().notes;
        const matches = query
          ? notes.filter(
              (n) =>
                n.title.toLowerCase().includes(query) ||
                n.content.toLowerCase().includes(query) ||
                n.tags.some((t) => t.toLowerCase().includes(query))
            )
          : notes;
        return makeResult(
          'searchNotes',
          true,
          `Found ${matches.length} note(s)${query ? ` matching "${query}"` : ''}.`,
          matches.length > 0 ? `Found ${matches.length} matching notes. Top note: ${matches[0].title}.` : 'No matching notes found.',
          { notes: matches, count: matches.length }
        );
      }

      case 'readNote': {
        const id = asNonEmptyString(params.id);
        const title = asNonEmptyString(params.title)?.toLowerCase();
        const notes = this.store.getSnapshot().notes;
        const note = notes.find((n) => (id && n.id === id) || (title && n.title.toLowerCase().includes(title))) ?? (id || title ? undefined : notes[0]);
        if (!note) {
          return makeResult('readNote', false, 'Note not found.', 'I could not find that note.', undefined, 'Note not found');
        }
        return makeResult('readNote', true, `${note.title}: ${note.content}`, `${note.title}. ${note.content}`, { note });
      }

      case 'updateNote': {
        const id = asNonEmptyString(params.id);
        const titleQuery = asNonEmptyString(params.title)?.toLowerCase();
        const notes = this.store.getSnapshot().notes;
        const existing = notes.find((n) => (id && n.id === id) || (titleQuery && n.title.toLowerCase().includes(titleQuery)));
        if (!existing) {
          return makeResult('updateNote', false, 'Note not found to update.', 'I could not find that note.', undefined, 'Note not found');
        }
        const updated: NoteEntry = {
          ...existing,
          title: asNonEmptyString(params.newTitle) ?? existing.title,
          content: asNonEmptyString(params.content) ?? existing.content,
          updatedAt: new Date().toISOString(),
        };
        await this.store.mutate((draft) => {
          draft.notes = draft.notes.map((n) => (n.id === existing.id ? updated : n));
        });
        return makeResult('updateNote', true, `Updated note "${updated.title}".`, `Updated note ${updated.title}.`, { note: updated });
      }

      case 'deleteNote': {
        const id = asNonEmptyString(params.id);
        if (this.store.getSnapshot().settings.confirmDestructiveActions && params.confirm !== true) {
          return makeResult('deleteNote', false, 'Confirmation required to delete note (confirm: true).', 'Please confirm note deletion.', { id }, 'Confirmation required', true);
        }
        if (!id) {
          return makeResult('deleteNote', false, 'Missing note id.', 'Missing note ID.', undefined, 'Missing id');
        }
        const before = this.store.getSnapshot().notes.length;
        await this.store.mutate((draft) => {
          draft.notes = draft.notes.filter((n) => n.id !== id);
        });
        const removed = before !== this.store.getSnapshot().notes.length;
        return makeResult('deleteNote', removed, removed ? `Deleted note ${id}.` : 'Note not found.', removed ? 'Note deleted.' : 'Note not found.', { id, removed });
      }

      // ── Module 4: Reminders & Tasks ─────────────────────────────────
      case 'createReminder': {
        const title = asNonEmptyString(params.title ?? params.text);
        if (!title) {
          return makeResult('createReminder', false, 'Missing reminder title.', 'What should I remind you about?', undefined, 'Missing title');
        }
        const priorityRaw = String(params.priority || 'normal').toLowerCase();
        const priority = priorityRaw === 'high' || priorityRaw === 'low' ? priorityRaw : 'normal';
        const reminder: ReminderEntry = {
          id: makeId('rem'),
          title,
          dueDate: asNonEmptyString(params.dueDate) ?? todayDate(),
          dueTime: asNonEmptyString(params.dueTime),
          completed: false,
          priority,
          createdAt: new Date().toISOString(),
        };
        await this.store.mutate((draft) => {
          draft.reminders = [reminder, ...draft.reminders];
        });
        const timePart = reminder.dueTime ? ` at ${reminder.dueTime}` : '';
        return makeResult(
          'createReminder',
          true,
          `Created reminder: "${reminder.title}"${timePart} (${reminder.dueDate}).`,
          `Reminder set for ${reminder.title}${timePart}.`,
          { reminder }
        );
      }

      case 'listReminders': {
        const includeCompleted = params.includeCompleted === true;
        let items = this.store.getSnapshot().reminders;
        if (!includeCompleted) {
          items = items.filter((r) => !r.completed);
        }
        return makeResult(
          'listReminders',
          true,
          `Found ${items.length} reminder(s): ${items.map((r) => `${r.title}${r.dueTime ? ` (${r.dueTime})` : ''}`).join('; ') || 'none'}.`,
          items.length === 0 ? 'You have no pending reminders.' : `You have ${items.length} reminders. First: ${items[0].title}.`,
          { reminders: items, count: items.length }
        );
      }

      case 'updateReminder': {
        const id = asNonEmptyString(params.id);
        const titleQuery = asNonEmptyString(params.title)?.toLowerCase();
        const existing = this.store
          .getSnapshot()
          .reminders.find((r) => (id && r.id === id) || (titleQuery && r.title.toLowerCase().includes(titleQuery)));
        if (!existing) {
          return makeResult('updateReminder', false, 'Reminder not found.', 'Could not find that reminder.', undefined, 'Not found');
        }
        const updated: ReminderEntry = {
          ...existing,
          title: asNonEmptyString(params.newTitle) ?? existing.title,
          dueDate: asNonEmptyString(params.dueDate) ?? existing.dueDate,
          dueTime: asNonEmptyString(params.dueTime) ?? existing.dueTime,
        };
        await this.store.mutate((draft) => {
          draft.reminders = draft.reminders.map((r) => (r.id === existing.id ? updated : r));
        });
        return makeResult('updateReminder', true, `Updated reminder "${updated.title}".`, `Updated reminder ${updated.title}.`, { reminder: updated });
      }

      case 'completeReminder': {
        const id = asNonEmptyString(params.id);
        const titleQuery = asNonEmptyString(params.title)?.toLowerCase();
        const existing = this.store
          .getSnapshot()
          .reminders.find((r) => (id && r.id === id) || (titleQuery && r.title.toLowerCase().includes(titleQuery)));
        if (!existing) {
          return makeResult('completeReminder', false, 'Reminder not found.', 'Reminder not found.', undefined, 'Not found');
        }
        const updated: ReminderEntry = { ...existing, completed: true };
        await this.store.mutate((draft) => {
          draft.reminders = draft.reminders.map((r) => (r.id === existing.id ? updated : r));
        });
        return makeResult('completeReminder', true, `Marked reminder "${updated.title}" completed.`, `Completed reminder ${updated.title}.`, { reminder: updated });
      }

      // ── Module 5: Calendar ──────────────────────────────────────────
      case 'createCalendarEvent': {
        const title = asNonEmptyString(params.title);
        if (!title) {
          return makeResult('createCalendarEvent', false, 'Missing event title.', 'What is the calendar event title?', undefined, 'Missing title');
        }
        const event: CalendarEventEntry = {
          id: makeId('cal'),
          title,
          date: asNonEmptyString(params.date) ?? todayDate(),
          startTime: asNonEmptyString(params.startTime) ?? '10:00',
          durationMinutes: asPositiveNumber(params.durationMinutes, 30) ?? 30,
          location: asNonEmptyString(params.location) ?? undefined,
          notes: asNonEmptyString(params.notes) ?? 'Mock local calendar event',
          createdAt: new Date().toISOString(),
        };
        await this.store.mutate((draft) => {
          draft.calendarEvents = [event, ...draft.calendarEvents];
        });
        return makeResult(
          'createCalendarEvent',
          true,
          `Scheduled "${event.title}" on ${event.date} at ${event.startTime} (${event.durationMinutes} min).`,
          `Scheduled ${event.title} at ${event.startTime}.`,
          { event }
        );
      }

      case 'getCalendarEvents': {
        const dateFilter = asNonEmptyString(params.date);
        const query = asNonEmptyString(params.query)?.toLowerCase();
        let events = this.store.getSnapshot().calendarEvents;
        if (dateFilter) events = events.filter((e) => e.date === dateFilter);
        if (query) events = events.filter((e) => e.title.toLowerCase().includes(query));
        return makeResult(
          'getCalendarEvents',
          true,
          `Found ${events.length} calendar event(s): ${events.map((e) => `${e.title} (${e.date} ${e.startTime})`).join('; ') || 'none'}.`,
          events.length === 0 ? 'No matching calendar events.' : `You have ${events.length} calendar events. Next: ${events[0].title} at ${events[0].startTime}.`,
          { events, count: events.length }
        );
      }

      case 'updateCalendarEvent': {
        const id = asNonEmptyString(params.id);
        const titleQuery = asNonEmptyString(params.title)?.toLowerCase();
        const existing = this.store
          .getSnapshot()
          .calendarEvents.find((e) => (id && e.id === id) || (titleQuery && e.title.toLowerCase().includes(titleQuery)));
        if (!existing) {
          return makeResult('updateCalendarEvent', false, 'Calendar event not found.', 'Calendar event not found.', undefined, 'Not found');
        }
        const updated: CalendarEventEntry = {
          ...existing,
          title: asNonEmptyString(params.newTitle) ?? existing.title,
          date: asNonEmptyString(params.date) ?? existing.date,
          startTime: asNonEmptyString(params.startTime) ?? existing.startTime,
          durationMinutes: asPositiveNumber(params.durationMinutes, existing.durationMinutes) ?? existing.durationMinutes,
        };
        await this.store.mutate((draft) => {
          draft.calendarEvents = draft.calendarEvents.map((e) => (e.id === existing.id ? updated : e));
        });
        return makeResult('updateCalendarEvent', true, `Updated event "${updated.title}".`, `Updated ${updated.title}.`, { event: updated });
      }

      case 'deleteCalendarEvent': {
        const id = asNonEmptyString(params.id);
        if (this.store.getSnapshot().settings.confirmDestructiveActions && params.confirm !== true) {
          return makeResult('deleteCalendarEvent', false, 'Confirmation required to delete event (confirm: true).', 'Please confirm deleting the calendar event.', { id }, 'Confirmation required', true);
        }
        if (!id) {
          return makeResult('deleteCalendarEvent', false, 'Missing event id.', 'Missing event ID.', undefined, 'Missing id');
        }
        const before = this.store.getSnapshot().calendarEvents.length;
        await this.store.mutate((draft) => {
          draft.calendarEvents = draft.calendarEvents.filter((e) => e.id !== id);
        });
        const removed = before !== this.store.getSnapshot().calendarEvents.length;
        return makeResult('deleteCalendarEvent', removed, removed ? `Deleted event ${id}.` : 'Event not found.', removed ? 'Calendar event deleted.' : 'Event not found.', { id, removed });
      }

      // ── Module 6: Expenses ──────────────────────────────────────────
      case 'logExpense': {
        const amount = asPositiveNumber(params.amount);
        if (!amount) {
          return makeResult('logExpense', false, 'Valid positive amount is required.', 'Please specify a valid expense amount.', undefined, 'Invalid or missing amount');
        }
        const currency = (asNonEmptyString(params.currency) ?? 'INR').toUpperCase();
        const category = asNonEmptyString(params.category) ?? 'General';
        const description = asNonEmptyString(params.description) ?? 'Voice expense entry';
        const expense: ExpenseEntry = {
          id: makeId('exp'),
          amount: Math.round(amount * 100) / 100,
          currency,
          category,
          description,
          spentAt: asNonEmptyString(params.spentAt) ?? new Date().toISOString(),
        };
        await this.store.mutate((draft) => {
          draft.expenses = [expense, ...draft.expenses];
        });
        return makeResult(
          'logExpense',
          true,
          `Logged expense: ${expense.currency} ${expense.amount} (${expense.category}) — ${expense.description}.`,
          `Logged ${expense.amount} ${expense.currency === 'INR' ? 'rupees' : expense.currency} for ${expense.description}.`,
          { expense }
        );
      }

      case 'getExpenses': {
        const category = asNonEmptyString(params.category)?.toLowerCase();
        const dateFilter = asNonEmptyString(params.date)?.slice(0, 10);
        let items = this.store.getSnapshot().expenses;
        if (category) items = items.filter((e) => e.category.toLowerCase().includes(category));
        if (dateFilter) items = items.filter((e) => e.spentAt.startsWith(dateFilter));
        return makeResult(
          'getExpenses',
          true,
          `Found ${items.length} expense(s).`,
          items.length === 0 ? 'No matching expenses found.' : `Found ${items.length} expenses totaling ${items.reduce((s, e) => s + e.amount, 0)} rupees.`,
          { expenses: items, count: items.length }
        );
      }

      case 'getExpenseSummary': {
        const targetDate = asNonEmptyString(params.date)?.slice(0, 10) ?? todayDate();
        const items = this.store.getSnapshot().expenses.filter((e) => e.spentAt.startsWith(targetDate));
        const total = Math.round(items.reduce((sum, e) => sum + e.amount, 0) * 100) / 100;
        const byCategory: Record<string, number> = {};
        for (const e of items) {
          byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
        }
        return makeResult(
          'getExpenseSummary',
          true,
          `[MOCK DATA] ${targetDate} expense total: INR ${total} across ${items.length} entries.`,
          `Your total expenses today are ${total} rupees across ${items.length} entries.`,
          { date: targetDate, total, currency: 'INR', count: items.length, byCategory }
        );
      }

      // ── Module 7: Personal Records ──────────────────────────────────
      case 'saveRecord': {
        const recordType = asNonEmptyString(params.type ?? params.recordType);
        if (!recordType) {
          return makeResult('saveRecord', false, 'Missing record type.', 'Please specify a record type.', undefined, 'Missing type');
        }
        const dataObj =
          params.data && typeof params.data === 'object' && !Array.isArray(params.data)
            ? (params.data as Record<string, unknown>)
            : { value: params.value ?? null, unit: params.unit ?? null, note: params.note ?? null };

        const record: PersonalRecordEntry = {
          id: makeId('rec'),
          recordType: recordType.toLowerCase(),
          data: dataObj,
          recordedAt: new Date().toISOString(),
        };
        await this.store.mutate((draft) => {
          draft.personalRecords = [record, ...draft.personalRecords];
        });
        return makeResult(
          'saveRecord',
          true,
          `Saved "${record.recordType}" record: ${JSON.stringify(record.data)}`,
          `Saved ${record.recordType} record.`,
          { record }
        );
      }

      case 'getRecords': {
        const typeFilter = asNonEmptyString(params.type ?? params.recordType)?.toLowerCase();
        let records = this.store.getSnapshot().personalRecords;
        if (typeFilter) records = records.filter((r) => r.recordType === typeFilter);
        return makeResult(
          'getRecords',
          true,
          `Found ${records.length} personal record(s)${typeFilter ? ` for "${typeFilter}"` : ''}.`,
          `Found ${records.length} personal records.`,
          { records, count: records.length }
        );
      }

      default:
        return makeResult(
          functionName,
          false,
          `Unsupported or unknown function: "${functionName}".`,
          `The function ${functionName} is not supported.`,
          undefined,
          `Unknown function: ${functionName}`
        );
    }
  }
}
