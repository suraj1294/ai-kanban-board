import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  const frontendDist = resolveFrontendDist();
  if (frontendDist) {
    app.useStaticAssets(frontendDist);

    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.get(/^(?!\/api(?:\/|$)|\/socket\.io(?:\/|$)).*/, (_req, res) => {
      res.sendFile(join(frontendDist, 'index.html'));
    });
  }

  const PORT = process.env.PORT || 5051;
  await app.listen(PORT);
  console.log(`🚀 NestJS API running on http://localhost:${PORT}/api`);
}

function resolveFrontendDist(): string | null {
  const candidates = [
    process.env.FRONTEND_DIST_DIR,
    join(process.cwd(), 'public'),
    join(process.cwd(), '../frontend/AIKanbanBoard-vue/dist'),
  ].filter((value): value is string => Boolean(value));

  return (
    candidates.find((path) => existsSync(join(path, 'index.html'))) || null
  );
}

void bootstrap();
