import { Inject, Injectable, HttpException, HttpStatus } from '@nestjs/common';
import type {
  AiTextProvider,
  AiTask,
  BoardSummary,
  TaskPriority,
} from './ai.types';
import { VALID_PRIORITIES } from './ai.types';
import { AI_TEXT_PROVIDER } from './ai.tokens';

@Injectable()
export class AiService {
  constructor(
    @Inject(AI_TEXT_PROVIDER)
    private readonly aiProvider: AiTextProvider,
  ) {}

  private extractJson(text: string): unknown {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1] : text;
    const start = candidate.search(/[[{]/);
    if (start === -1)
      throw new HttpException(
        'AI returned an unexpected response',
        HttpStatus.BAD_GATEWAY,
      );
    const end = Math.max(
      candidate.lastIndexOf(']'),
      candidate.lastIndexOf('}'),
    );
    try {
      return JSON.parse(candidate.slice(start, end + 1));
    } catch {
      throw new HttpException(
        'Failed to parse AI response',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }

  private async runPrompt(prompt: string): Promise<string> {
    return this.aiProvider.complete(prompt);
  }

  private normalizeTask(t: Record<string, unknown>): AiTask {
    const rawPriority = typeof t.priority === 'string' ? t.priority : '';
    const rawTitle =
      typeof t.title === 'string'
        ? t.title
        : typeof t.name === 'string'
          ? t.name
          : '';
    const rawDescription =
      typeof t.description === 'string' ? t.description : '';

    return {
      title: rawTitle.trim().slice(0, 200),
      description: rawDescription.trim().slice(0, 1000),
      priority: VALID_PRIORITIES.includes(rawPriority as TaskPriority)
        ? (rawPriority as TaskPriority)
        : 'medium',
    };
  }

  async generateTasks(goal: string, count = 6): Promise<AiTask[]> {
    const prompt = `You are a senior project manager. Break the following project goal into ${count} concrete, actionable Kanban tasks.
Goal: "${goal}"

Respond ONLY with a JSON array. Each item: { "title": string, "description": string (1-2 sentences), "priority": "low"|"medium"|"high"|"urgent" }.
No markdown, no commentary.`;
    const json = this.extractJson(await this.runPrompt(prompt));
    if (!Array.isArray(json)) {
      throw new HttpException(
        'AI did not return a task list',
        HttpStatus.BAD_GATEWAY,
      );
    }

    return json
      .filter((item): item is Record<string, unknown> => this.isRecord(item))
      .map((item) => this.normalizeTask(item))
      .filter((task) => task.title.length > 0);
  }

  async breakdownTask(
    title: string,
    description = '',
    count = 5,
  ): Promise<AiTask[]> {
    const prompt = `Break the following task into ${count} smaller, sequential subtasks.
Task title: "${title}"
Task details: "${description || 'n/a'}"

Respond ONLY with a JSON array. Each item: { "title": string, "description": string (short), "priority": "low"|"medium"|"high"|"urgent" }.
No markdown, no commentary.`;
    const json = this.extractJson(await this.runPrompt(prompt));
    if (!Array.isArray(json)) {
      throw new HttpException(
        'AI did not return subtasks',
        HttpStatus.BAD_GATEWAY,
      );
    }

    return json
      .filter((item): item is Record<string, unknown> => this.isRecord(item))
      .map((item) => this.normalizeTask(item))
      .filter((task) => task.title.length > 0);
  }

  async summarizeBoard(
    boardTitle: string,
    columns: { title: string; tasks: { title: string; priority: string }[] }[],
  ): Promise<BoardSummary> {
    const snapshot = columns
      .map(
        (c) =>
          `${c.title} (${c.tasks.length}):\n` +
          (c.tasks.map((t) => `  - ${t.title} [${t.priority}]`).join('\n') ||
            '  (none)'),
      )
      .join('\n');

    const prompt = `You are a scrum master. Write a concise sprint summary for the Kanban board "${boardTitle}".
Current board state:
${snapshot}

Respond ONLY with JSON: {
  "headline": string (one sentence overview),
  "completed": string[] (key done items),
  "inProgress": string[] (what's actively being worked),
  "risks": string[] (blockers/risks/overdue concerns),
  "recommendations": string[] (next priorities)
}
No markdown, no commentary.`;
    const result = this.extractJson(await this.runPrompt(prompt));

    if (!this.isRecord(result)) {
      throw new HttpException(
        'AI did not return a valid board summary',
        HttpStatus.BAD_GATEWAY,
      );
    }

    const toStringArray = (value: unknown): string[] =>
      Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string')
        : [];

    return {
      headline:
        typeof result.headline === 'string' ? result.headline : 'Board summary',
      completed: toStringArray(result.completed),
      inProgress: toStringArray(result.inProgress),
      risks: toStringArray(result.risks),
      recommendations: toStringArray(result.recommendations),
    };
  }
}
