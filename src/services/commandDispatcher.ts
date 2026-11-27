import { extractCommandFromIntent, parseDeepLinkUri } from '../parsers/intentParser';
import { parseVoiceCommand } from '../parsers/voiceCommandParser';
import { CAPABILITY_CATALOG } from '../registry/capabilitiesCatalog';
import { FunctionRegistry } from '../registry/functionRegistry';
import { VocaStore } from '../storage/vocaStore';
import type {
  AppLifecycleState,
  DiagnosticLogEntry,
  FunctionResult,
  InvocationSource,
  NativeIntentPayload,
  ParsedCommand,
} from '../types/voca';
import { parseWithOptionalGeminiApi } from './geminiOptionalClient';

export interface DispatchOutcome {
  results: FunctionResult[];
  parsedCommands: ParsedCommand[];
  logEntry: DiagnosticLogEntry;
}

export class CommandDispatcher {
  private recentlyHandledDeepLinks = new Map<string, number>();

  constructor(
    private store: VocaStore,
    private registry: FunctionRegistry,
    private speakFn?: (text: string) => void
  ) {}

  private isDuplicateUri(uri: string): boolean {
    const now = Date.now();
    for (const [k, ts] of this.recentlyHandledDeepLinks.entries()) {
      if (now - ts > 1500) this.recentlyHandledDeepLinks.delete(k);
    }
    const prev = this.recentlyHandledDeepLinks.get(uri);
    this.recentlyHandledDeepLinks.set(uri, now);
    return prev !== undefined && now - prev <= 1500;
  }

  private async markCapabilityFromFunction(functionName: string, ok: boolean, summary: string) {
    const cap = CAPABILITY_CATALOG.find((c) => c.functionName === functionName);
    if (cap) {
      await this.store.updateCapabilityState(cap.id, ok ? 'Passed' : 'Failed', summary);
    }
  }

  private maybeSpeak(text: string) {
    if (!this.store.getSnapshot().settings.spokenFeedbackEnabled) return;
    if (this.speakFn && text.trim()) {
      this.speakFn(text);
    }
  }

  async dispatchNativeIntent(payload: NativeIntentPayload): Promise<DispatchOutcome> {
    if (payload.duplicate) {
      const logEntry: DiagnosticLogEntry = {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        intentAction: payload.action,
        intentExtras: payload.extras,
        dataUri: payload.dataUri,
        invocationSource: payload.sourceHint,
        sourceVerifiable: payload.sourceHint !== 'gemini_assistant',
        recognizedText: null,
        parsedFunction: null,
        parsedParameters: null,
        resultSummary: 'Duplicate Intent ignored by deduplication guard.',
        error: null,
        appState: payload.appStateAtReceipt,
        duplicateIgnored: true,
      };
      await this.store.appendLog(logEntry);
      return { results: [], parsedCommands: [], logEntry };
    }

    if (payload.dataUri) {
      this.recentlyHandledDeepLinks.set(payload.dataUri, Date.now());
    }

    const parsedCommands = extractCommandFromIntent(payload, parseVoiceCommand);
    return this.executeParsedCommands({
      parsedCommands,
      intentAction: payload.action,
      intentExtras: payload.extras,
      dataUri: payload.dataUri,
      invocationSource: payload.sourceHint,
      sourceVerifiable: true,
      recognizedText:
        typeof payload.extras?.command === 'string'
          ? payload.extras.command
          : typeof payload.extras?.text === 'string'
          ? payload.extras.text
          : payload.dataUri,
      appState: payload.appStateAtReceipt,
    });
  }

  async dispatchDeepLinkUrl(url: string, appState: AppLifecycleState = 'foreground'): Promise<DispatchOutcome | null> {
    if (this.isDuplicateUri(url)) {
      return null;
    }
    const parsed = parseDeepLinkUri(url);
    if (!parsed) return null;

    const isAppAction = url.toLowerCase().startsWith('voca://app-action/');
    return this.executeParsedCommands({
      parsedCommands: [parsed],
      intentAction: 'android.intent.action.VIEW',
      intentExtras: null,
      dataUri: url,
      invocationSource: isAppAction ? 'app_action' : 'deep_link',
      sourceVerifiable: true,
      recognizedText: url,
      appState,
    });
  }

  async dispatchVoiceText(
    transcript: string,
    source: InvocationSource = 'in_app_voice'
  ): Promise<DispatchOutcome> {
    const settings = this.store.getSnapshot().settings;
    let parsedCommands: ParsedCommand[] | null = null;
    let apiError: string | null = null;

    if (settings.aiProcessingMode === 'gemini_api_optional') {
      try {
        parsedCommands = await parseWithOptionalGeminiApi(transcript, settings);
      } catch (err) {
        apiError = err instanceof Error ? err.message : String(err);
      }
    }

    if (!parsedCommands) {
      parsedCommands = parseVoiceCommand(transcript);
    }

    return this.executeParsedCommands({
      parsedCommands,
      intentAction: null,
      intentExtras: apiError ? { geminiApiFallbackReason: apiError } : null,
      dataUri: null,
      invocationSource: source,
      sourceVerifiable: true,
      recognizedText: transcript,
      appState: 'foreground',
    });
  }

  async dispatchDirectFunction(
    functionName: string,
    params: Record<string, unknown>,
    source: InvocationSource = 'manual_ui'
  ): Promise<DispatchOutcome> {
    const parsed: ParsedCommand = {
      functionName,
      params,
      confidence: 1,
      parserSource: 'local_nlu',
      rawText: `${functionName}(${JSON.stringify(params)})`,
    };
    return this.executeParsedCommands({
      parsedCommands: [parsed],
      intentAction: null,
      intentExtras: null,
      dataUri: null,
      invocationSource: source,
      sourceVerifiable: true,
      recognizedText: null,
      appState: 'foreground',
    });
  }

  private async executeParsedCommands(meta: {
    parsedCommands: ParsedCommand[];
    intentAction: string | null;
    intentExtras: Record<string, unknown> | null;
    dataUri: string | null;
    invocationSource: InvocationSource;
    sourceVerifiable: boolean;
    recognizedText: string | null;
    appState: AppLifecycleState;
  }): Promise<DispatchOutcome> {
    const results: FunctionResult[] = [];
    const errors: string[] = [];

    for (const cmd of meta.parsedCommands) {
      if (cmd.functionName === 'unsupported' || cmd.unsupportedReason) {
        const res: FunctionResult = {
          ok: false,
          functionName: 'unsupported',
          summary: cmd.unsupportedReason || 'Unsupported voice command.',
          spokenText: cmd.unsupportedReason || 'Sorry, that capability is not supported.',
          error: cmd.unsupportedReason || 'Unsupported',
          isMockData: true,
          executedAt: new Date().toISOString(),
        };
        results.push(res);
        errors.push(res.summary);
        continue;
      }

      const res = await this.registry.execute(cmd.functionName, cmd.params);
      results.push(res);
      if (!res.ok && res.error) {
        errors.push(res.error);
      }
      await this.markCapabilityFromFunction(cmd.functionName, res.ok, res.summary);
    }

    const combinedSummary = results.map((r) => r.summary).join(' | ');
    const combinedSpoken = results.map((r) => r.spokenText).join(' ');
    this.maybeSpeak(combinedSpoken);

    const primary = meta.parsedCommands[0];
    const logEntry: DiagnosticLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      intentAction: meta.intentAction,
      intentExtras: meta.intentExtras,
      dataUri: meta.dataUri,
      invocationSource: meta.invocationSource,
      sourceVerifiable: meta.sourceVerifiable,
      recognizedText: meta.recognizedText,
      parsedFunction:
        meta.parsedCommands.length > 1
          ? meta.parsedCommands.map((c) => c.functionName).join(', ')
          : primary?.functionName ?? null,
      parsedParameters: primary?.params ?? null,
      resultSummary: combinedSummary || null,
      error: errors.length > 0 ? errors.join('; ') : null,
      appState: meta.appState,
    };

    await this.store.appendLog(logEntry);
    return { results, parsedCommands: meta.parsedCommands, logEntry };
  }
}
