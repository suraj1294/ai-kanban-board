import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus } from '@nestjs/common';
import { AiService } from './ai.service';
import { AI_TEXT_PROVIDER } from './ai.tokens';
import type { AiTextProvider } from './ai.types';

interface AiServiceTestAccess {
  extractJson(text: string): unknown;
  normalizeTask(input: Record<string, unknown>): {
    title: string;
    description: string;
    priority: string;
  };
}

describe('AiService', () => {
  let service: AiService;
  let provider: jest.Mocked<AiTextProvider>;

  beforeEach(async () => {
    provider = {
      complete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        {
          provide: AI_TEXT_PROVIDER,
          useValue: provider,
        },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  const getTestAccess = (): AiServiceTestAccess =>
    service as unknown as AiServiceTestAccess;

  describe('extractJson', () => {
    it('should parse plain JSON', () => {
      const result = getTestAccess().extractJson('[{"title": "Test"}]');
      expect(result).toEqual([{ title: 'Test' }]);
    });

    it('should extract JSON from markdown fences', () => {
      const result = getTestAccess().extractJson(
        '```json\n[{"title": "Test"}]\n```',
      );
      expect(result).toEqual([{ title: 'Test' }]);
    });

    it('should throw 502 on invalid JSON', () => {
      try {
        getTestAccess().extractJson('not json');
        throw new Error('Expected extractJson to throw');
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect(error).toHaveProperty('status', HttpStatus.BAD_GATEWAY);
      }
    });
  });

  describe('normalizeTask', () => {
    it('should normalize task fields', () => {
      const result = getTestAccess().normalizeTask({
        title: '  My Task  ',
        description: '  Desc  ',
        priority: 'urgent',
      });
      expect(result.title).toBe('My Task');
      expect(result.priority).toBe('urgent');
    });

    it('should default invalid priority to medium', () => {
      const result = getTestAccess().normalizeTask({
        title: 'Test',
        priority: 'invalid',
      });
      expect(result.priority).toBe('medium');
    });

    it('should fallback to name field for title', () => {
      const result = getTestAccess().normalizeTask({ name: 'Fallback' });
      expect(result.title).toBe('Fallback');
    });
  });

  it('should propagate provider failures as-is', async () => {
    provider.complete.mockRejectedValueOnce(
      new HttpException('provider down', HttpStatus.SERVICE_UNAVAILABLE),
    );

    await expect(service.generateTasks('test', 3)).rejects.toThrow(
      HttpException,
    );
  });
});
