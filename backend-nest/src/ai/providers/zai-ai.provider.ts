import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AiTextProvider } from '../ai.types';

interface ZaiChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
      reasoning_content?: string | null;
    };
  }>;
  message?: string;
}

@Injectable()
export class ZaiAiProvider implements AiTextProvider {
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly temperature: number;
  private readonly maxTokens: number;
  private readonly thinkingType: 'enabled' | 'disabled';

  constructor(private readonly configService: ConfigService) {
    this.baseUrl =
      this.configService.get<string>('ZAI_BASE_URL') ||
      'https://api.z.ai/api/paas/v4';
    this.model = this.configService.get<string>('ZAI_MODEL') || 'glm-4.5';
    this.temperature = Number(
      this.configService.get<string>('ZAI_TEMPERATURE') || '0.6',
    );
    this.maxTokens = Number(
      this.configService.get<string>('ZAI_MAX_TOKENS') || '4096',
    );
    this.thinkingType =
      this.configService.get<'enabled' | 'disabled'>('ZAI_THINKING_TYPE') ||
      'disabled';
  }

  private getApiKey(): string {
    const key = this.configService.get<string>('ZAI_API_KEY');
    if (!key || key === 'your-zai-api-key') {
      throw new HttpException(
        'Z.AI API key is not configured on the server',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    return key;
  }

  async complete(prompt: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.getApiKey()}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: 'user', content: prompt }],
        thinking: {
          type: this.thinkingType,
        },
        max_tokens: this.maxTokens,
        temperature: this.temperature,
        stream: false,
      }),
    });

    let payload: ZaiChatCompletionResponse | null = null;

    try {
      payload = (await response.json()) as ZaiChatCompletionResponse;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      if (response.status === 429) {
        throw new HttpException(
          'AI quota exceeded. Check your Z.AI plan/billing and try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      if (
        response.status === 400 ||
        response.status === 401 ||
        response.status === 403
      ) {
        throw new HttpException(
          'AI request rejected — verify your ZAI_API_KEY and model settings are valid.',
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }

      throw new HttpException(
        payload?.message ||
          'The Z.AI service is temporarily unavailable. Please try again.',
        HttpStatus.BAD_GATEWAY,
      );
    }

    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new HttpException(
        'Z.AI returned an empty response',
        HttpStatus.BAD_GATEWAY,
      );
    }

    return content;
  }
}
