import { Injectable, Logger } from '@nestjs/common';
import { ExtractionResponseSchema, type ExtractionResponse } from '@nudge/shared';
import { GeminiService } from './gemini.service.js';
import { LocalExtractionService } from './local-extraction.service.js';
import { buildSystemPrompt, buildUserPrompt } from './prompts.js';
import { TasksService } from '../tasks/tasks.service.js';
import { CategoriesService } from '../categories/categories.service.js';

const REFERENCE_INTENTS = new Set(['UPDATE_TASK', 'DELETE_TASK', 'COMPLETE_TASK', 'RESCHEDULE_TASK', 'SET_REMINDER', 'REMOVE_REMINDER']);

export interface RecentMessage {
  role: 'USER' | 'ASSISTANT';
  content: string;
}

const FALLBACK_RESPONSE: ExtractionResponse = {
  operations: [],
  needsClarification: false,
  clarification: null,
  assistantReply: "Sorry, I couldn't quite understand that. Could you rephrase it?",
};

@Injectable()
export class ExtractionPipelineService {
  private readonly logger = new Logger(ExtractionPipelineService.name);

  constructor(
    private readonly local: LocalExtractionService,
    private readonly gemini: GeminiService,
    private readonly tasks: TasksService,
    private readonly categories: CategoriesService,
  ) {}

  async extract(
    userId: string,
    message: string,
    timezone: string,
    nowIso: string,
    recentMessages: RecentMessage[],
  ): Promise<ExtractionResponse> {
    const now = new Date(nowIso);

    let response = this.local.tryExtract(message, now, timezone);
    if (!response) {
      response = await this.extractWithGemini(userId, message, timezone, nowIso, recentMessages);
    }

    await this.resolveReferences(userId, response);
    return response;
  }

  private async extractWithGemini(
    userId: string,
    message: string,
    timezone: string,
    nowIso: string,
    recentMessages: RecentMessage[],
  ): Promise<ExtractionResponse> {
    const categories = (await this.categories.list(userId)).map((c) => c.name);
    const ctx = { nowIso, timezone, categories, recentMessages };

    try {
      const raw = await this.gemini.generateJson(buildSystemPrompt(ctx), buildUserPrompt(message, ctx));
      const parsed = this.safeJsonParse(raw);
      const result = ExtractionResponseSchema.safeParse(parsed);
      if (!result.success) {
        this.logger.warn(`Gemini response failed validation: ${result.error.message}`);
        return FALLBACK_RESPONSE;
      }
      return result.data;
    } catch (error) {
      this.logger.error('Extraction via Gemini failed', error as Error);
      return FALLBACK_RESPONSE;
    }
  }

  private safeJsonParse(raw: string): unknown {
    try {
      return JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  private async resolveReferences(userId: string, response: ExtractionResponse) {
    for (let i = 0; i < response.operations.length; i++) {
      const op = response.operations[i];
      if (!REFERENCE_INTENTS.has(op.intent) || !op.referencedTaskQuery || op.referencedTaskId) continue;

      const candidates = await this.tasks.findCandidatesByText(userId, op.referencedTaskQuery);
      if (candidates.length === 1) {
        op.referencedTaskId = candidates[0].task.id;
      } else if (candidates.length > 1) {
        response.needsClarification = true;
        response.clarification = {
          question: `Which task did you mean?`,
          options: candidates.slice(0, 4).map((c) => c.task.title),
          relatedOperationIndex: i,
        };
      } else {
        response.needsClarification = true;
        response.clarification = {
          question: `I couldn't find a task matching "${op.referencedTaskQuery}". Could you tell me which task?`,
          options: [],
          relatedOperationIndex: i,
        };
      }
    }
  }
}
