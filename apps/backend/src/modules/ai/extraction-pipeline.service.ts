import { Injectable } from '@nestjs/common';
import type { ExtractionResponse } from '@nudge/shared';
import { LocalExtractionService } from './local-extraction.service.js';
import { TasksService } from '../tasks/tasks.service.js';

const REFERENCE_INTENTS = new Set(['UPDATE_TASK', 'DELETE_TASK', 'COMPLETE_TASK', 'RESCHEDULE_TASK', 'SET_REMINDER', 'REMOVE_REMINDER']);

export interface RecentMessage {
  role: 'USER' | 'ASSISTANT';
  content: string;
}

@Injectable()
export class ExtractionPipelineService {
  constructor(
    private readonly local: LocalExtractionService,
    private readonly tasks: TasksService,
  ) {}

  async extract(
    userId: string,
    message: string,
    timezone: string,
    nowIso: string,
    recentMessages: RecentMessage[],
  ): Promise<ExtractionResponse> {
    const now = new Date(nowIso);
    const response = this.local.extract(message, now, timezone, recentMessages);

    await this.resolveReferences(userId, response);
    return response;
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
