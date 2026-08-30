import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import type { AiTextProvider } from '../ai.types';

interface ErrorLike {
  status?: number;
  statusCode?: number;
  message?: string;
}

@Injectable()
export class GeminiAiProvider implements AiTextProvider {
  private client: GoogleGenAI | null = null;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    this.model =
      this.configService.get<string>('GEMINI_MODEL') || 'gemini-2.0-flash';
  }

  private getClient(): GoogleGenAI {
    const key = this.configService.get<string>('GEMINI_API_KEY');
    if (!key || key === 'your-gemini-api-key') {
      throw new HttpException(
        'Gemini API key is not configured on the server',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: key });
    }

    return this.client;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }

  async complete(prompt: string): Promise<string> {
    try {
      const response = await this.getClient().models.generateContent({
        model: this.model,
        contents: prompt,
      });

      return response.text || '';
    } catch (err: unknown) {
      if (err instanceof HttpException) throw err;

      const error = this.isRecord(err) ? (err as ErrorLike) : undefined;
      const status = error?.status ?? error?.statusCode;

      if (status === 429) {
        throw new HttpException(
          'AI quota exceeded. Check your Gemini plan/billing and try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      if (status === 400 || status === 401 || status === 403) {
        throw new HttpException(
          'AI request rejected — verify your GEMINI_API_KEY is valid.',
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }

      console.error('Gemini request failed:', error?.message ?? String(err));
      throw new HttpException(
        'The AI service is temporarily unavailable. Please try again.',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}
