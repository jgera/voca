import { parseDeepLinkUri } from '../src/parsers/intentParser';
import { parseVoiceCommand } from '../src/parsers/voiceCommandParser';
import { FunctionRegistry } from '../src/registry/functionRegistry';
import { CommandDispatcher } from '../src/services/commandDispatcher';
import { MemoryPersistenceDriver, VocaStore } from '../src/storage/vocaStore';
import type { NativeIntentPayload } from '../src/types/voca';

describe('Intent parsing, Voice NLU, and CommandDispatcher', () => {
  let store: VocaStore;
  let dispatcher: CommandDispatcher;

  beforeEach(async () => {
    store = new VocaStore(new MemoryPersistenceDriver());
    await store.init();
    const registry = new FunctionRegistry(store);
    dispatcher = new CommandDispatcher(store, registry);
  });

  it('parses voca://test and App Actions URL templates accurately', () => {
    const testRoute = parseDeepLinkUri('voca://test?text=ColdStartCheck');
    expect(testRoute?.functionName).toBe('echoParameter');
    expect(testRoute?.params.text).toBe('ColdStartCheck');

    const recordFood = parseDeepLinkUri(
      'voca://app-action/record-food?food=chapati&value=2&unit=piece&meal=https%3A%2F%2Fschema.googleapis.com%2FMealTypeBreakfast'
    );
    expect(recordFood?.functionName).toBe('logFood');
    expect(recordFood?.params.foodName).toBe('chapati');
    expect(recordFood?.params.quantity).toBe(2);
    expect(recordFood?.params.mealType).toBe('breakfast');

    const getFood = parseDeepLinkUri('voca://app-action/get-food?nutrient=Protein');
    expect(getFood?.functionName).toBe('getDailyNutrition');
    expect(getFood?.params.nutrient).toBe('Protein');
  });

  it('parses primary Gemini target voice command with multiple Indian food items', () => {
    const cmds = parseVoiceCommand('Hey Google, log two chapatis and dal for breakfast using Voca.');
    expect(cmds).toHaveLength(1);
    expect(cmds[0].functionName).toBe('logFood');
    expect(cmds[0].params.mealType).toBe('breakfast');
    expect(cmds[0].params.items).toEqual([
      { foodName: 'chapatis', quantity: 2, unit: undefined },
      { foodName: 'dal', quantity: 1 },
    ]);
  });

  it('handles Hinglish, STT homophones, INR expenses, multi-action commands, and unsupported actions honestly', () => {
    const hinglish = parseVoiceCommand('Nashte mein do chapati aur ek bowl dal log karo');
    expect(hinglish[0].functionName).toBe('logFood');
    expect(hinglish[0].params.mealType).toBe('breakfast');

    const sttHomophone = parseVoiceCommand('log to chapatis for breakfast');
    expect(sttHomophone[0].functionName).toBe('logFood');
    expect(sttHomophone[0].params.items).toEqual([{ foodName: 'chapatis', quantity: 2, unit: undefined }]);

    const expense = parseVoiceCommand('Log 250 rupees for groceries in Voca');
    expect(expense[0].functionName).toBe('logExpense');
    expect(expense[0].params.amount).toBe(250);
    expect(expense[0].params.currency).toBe('INR');

    const multi = parseVoiceCommand('Log 2 idlis for breakfast and remind me to stretch at 6 PM');
    expect(multi).toHaveLength(2);
    expect(multi[0].functionName).toBe('logFood');
    expect(multi[1].functionName).toBe('createReminder');

    const unsupported = parseVoiceCommand('Send WhatsApp message to Rahul');
    expect(unsupported[0].functionName).toBe('unsupported');
    expect(unsupported[0].unsupportedReason).toBeTruthy();
  });

  it('ignores duplicate Native Intents and logs diagnostic metadata', async () => {
    const payload: NativeIntentPayload = {
      intentId: 'intent_1',
      action: 'android.intent.action.VIEW',
      dataUri: 'voca://app-action/record-food?food=butter&value=10&unit=grams&meal=MealTypeBreakfast',
      extras: {},
      categories: ['android.intent.category.DEFAULT'],
      flags: 0,
      receivedAt: new Date().toISOString(),
      launchMode: 'initial',
      appStateAtReceipt: 'cold_start',
      duplicate: false,
      sourceHint: 'app_action',
    };

    const outcome = await dispatcher.dispatchNativeIntent(payload);
    expect(outcome.results[0].ok).toBe(true);
    expect(store.getSnapshot().logs[0].invocationSource).toBe('app_action');

    const dupOutcome = await dispatcher.dispatchNativeIntent({ ...payload, duplicate: true });
    expect(dupOutcome.results).toHaveLength(0);
    expect(dupOutcome.logEntry.duplicateIgnored).toBe(true);
  });
});
