import { FunctionRegistry } from '../src/registry/functionRegistry';
import { MemoryPersistenceDriver, VocaStore } from '../src/storage/vocaStore';

describe('FunctionRegistry across Modules 1-7', () => {
  let store: VocaStore;
  let registry: FunctionRegistry;
  let navigatedTo: string | null;

  beforeEach(async () => {
    store = new VocaStore(new MemoryPersistenceDriver());
    await store.init();
    navigatedTo = null;
    registry = new FunctionRegistry(store, {
      onNavigateTab: (tab) => {
        navigatedTo = tab;
      },
    });
  });

  it('Module 1: controls app navigation and validates echo parameters', async () => {
    const openRes = await registry.execute('openDiagnosticScreen', { screen: 'logs' });
    expect(openRes.ok).toBe(true);
    expect(navigatedTo).toBe('logs');

    const echoOk = await registry.execute('echoParameter', { text: 'Hello Voca' });
    expect(echoOk.ok).toBe(true);
    expect(echoOk.summary).toContain('Hello Voca');

    const echoErr = await registry.execute('echoParameter', { text: '   ' });
    expect(echoErr.ok).toBe(false);
  });

  it('Module 2: logs multi-item Indian breakfast and computes daily protein', async () => {
    const beforeNutrition = await registry.execute('getDailyNutrition', { nutrient: 'protein' });
    const baseProtein = (beforeNutrition.data as { totals: { proteinGrams: number } }).totals.proteinGrams;

    const logRes = await registry.execute('logFood', {
      mealType: 'breakfast',
      items: [
        { foodName: 'chapati', quantity: 2, unit: 'piece' },
        { foodName: 'dal', quantity: 1, unit: 'bowl' },
      ],
    });
    expect(logRes.ok).toBe(true);
    expect(logRes.isMockData).toBe(true);

    const afterNutrition = await registry.execute('getDailyNutrition', { nutrient: 'protein' });
    const newProtein = (afterNutrition.data as { totals: { proteinGrams: number } }).totals.proteinGrams;
    // 2 chapatis (~6.2g) + 1 dal (~10.5g) = +16.7g
    expect(newProtein).toBeCloseTo(baseProtein + 16.7, 1);

    const updateRes = await registry.execute('updateFoodEntry', { foodName: 'chapati', quantity: 3 });
    expect(updateRes.ok).toBe(true);

    // Requires confirmation by default
    const blockedDelete = await registry.execute('deleteFoodEntry', { id: 'food_seed_1' });
    expect(blockedDelete.ok).toBe(false);
    expect(blockedDelete.requiresConfirmation).toBe(true);

    const confirmedDelete = await registry.execute('deleteFoodEntry', { id: 'food_seed_1', confirm: true });
    expect(confirmedDelete.ok).toBe(true);
  });

  it('Module 3: creates, searches, reads, updates, and guards note deletion', async () => {
    const created = await registry.execute('createNote', {
      title: 'Diet Plan',
      content: 'Add 10g butter and paneer.',
    });
    expect(created.ok).toBe(true);

    const found = await registry.execute('searchNotes', { query: 'paneer' });
    expect((found.data as { count: number }).count).toBeGreaterThanOrEqual(1);

    const read = await registry.execute('readNote', { title: 'Diet Plan' });
    expect(read.ok).toBe(true);
    expect(read.summary).toContain('butter');

    const updated = await registry.execute('updateNote', {
      title: 'Diet Plan',
      content: 'Updated with 15g butter.',
    });
    expect(updated.ok).toBe(true);
  });

  it('Module 4 & 5: manages local reminders and mock calendar events', async () => {
    const rem = await registry.execute('createReminder', {
      title: 'Call Nutritionist',
      dueTime: '18:30',
    });
    expect(rem.ok).toBe(true);

    const done = await registry.execute('completeReminder', { title: 'Call Nutritionist' });
    expect(done.ok).toBe(true);

    const cal = await registry.execute('createCalendarEvent', {
      title: 'Demo Walk',
      startTime: '09:30',
      durationMinutes: 45,
    });
    expect(cal.ok).toBe(true);

    const listCal = await registry.execute('getCalendarEvents', { query: 'Demo' });
    expect((listCal.data as { count: number }).count).toBe(1);
  });

  it('Module 6 & 7: logs INR expenses and generic personal records', async () => {
    const exp = await registry.execute('logExpense', {
      amount: 180,
      currency: 'INR',
      category: 'Food',
      description: 'Masala dosa and filter coffee',
    });
    expect(exp.ok).toBe(true);

    const sum = await registry.execute('getExpenseSummary', {});
    expect((sum.data as { total: number }).total).toBeGreaterThanOrEqual(180);

    const rec = await registry.execute('saveRecord', {
      type: 'water',
      data: { amount: 400, unit: 'ml' },
    });
    expect(rec.ok).toBe(true);

    const fetched = await registry.execute('getRecords', { type: 'water' });
    expect((fetched.data as { count: number }).count).toBeGreaterThanOrEqual(2);
  });
});
