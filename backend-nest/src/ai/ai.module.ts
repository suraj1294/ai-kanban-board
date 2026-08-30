import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { RealtimeModule } from '../realtime/realtime.module';
import { AI_TEXT_PROVIDER } from './ai.tokens';
import { GeminiAiProvider } from './providers/gemini-ai.provider';
import { ZaiAiProvider } from './providers/zai-ai.provider';

@Module({
  imports: [ConfigModule, RealtimeModule],
  controllers: [AiController],
  providers: [
    GeminiAiProvider,
    ZaiAiProvider,
    {
      provide: AI_TEXT_PROVIDER,
      inject: [ConfigService, GeminiAiProvider, ZaiAiProvider],
      useFactory: (
        configService: ConfigService,
        geminiProvider: GeminiAiProvider,
        zaiProvider: ZaiAiProvider,
      ) => {
        const provider =
          configService.get<string>('AI_PROVIDER')?.toLowerCase() || 'gemini';

        switch (provider) {
          case 'zai':
          case 'z.ai':
            return zaiProvider;
          case 'gemini':
          default:
            return geminiProvider;
        }
      },
    },
    AiService,
  ],
})
export class AiModule {}
