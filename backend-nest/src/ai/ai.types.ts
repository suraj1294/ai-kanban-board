export const VALID_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

export type TaskPriority = (typeof VALID_PRIORITIES)[number];

export interface AiTask {
  title: string;
  description: string;
  priority: TaskPriority;
}

export interface BoardSummary {
  headline: string;
  completed: string[];
  inProgress: string[];
  risks: string[];
  recommendations: string[];
}

export interface AiTextProvider {
  complete(prompt: string): Promise<string>;
}
