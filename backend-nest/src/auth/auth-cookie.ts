import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request } from 'express';

const DEFAULT_COOKIE_NAME = 'kanban_token';
const DEFAULT_COOKIE_SAME_SITE = 'lax';

export function getAuthCookieName(configService: ConfigService): string {
  return configService.get<string>('COOKIE_NAME') || DEFAULT_COOKIE_NAME;
}

export function buildAuthCookieOptions(
  configService: ConfigService,
): CookieOptions {
  const secure = resolveCookieSecure(
    configService.get<string>('COOKIE_SECURE'),
    configService.get<string>('NODE_ENV'),
  );
  const sameSite = (configService.get<string>('COOKIE_SAME_SITE') ||
    DEFAULT_COOKIE_SAME_SITE) as NonNullable<CookieOptions['sameSite']>;
  const maxAge = parseCookieMaxAge(configService.get<string>('JWT_EXPIRES_IN'));
  const domain = configService.get<string>('COOKIE_DOMAIN');

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    ...(typeof maxAge === 'number' ? { maxAge } : {}),
    ...(domain ? { domain } : {}),
  };
}

export function clearAuthCookie(configService: ConfigService): CookieOptions {
  const options = buildAuthCookieOptions(configService);
  return {
    ...options,
    maxAge: 0,
    expires: new Date(0),
  };
}

export function extractTokenFromRequest(
  request: Pick<Request, 'headers'> & {
    cookies?: Record<string, unknown>;
  },
  cookieName: string,
): string | null {
  const cookieValue = request.cookies?.[cookieName];
  if (typeof cookieValue === 'string' && cookieValue) {
    return cookieValue;
  }

  const cookies = parseCookieHeader(request.headers.cookie);
  const token = cookies[cookieName];
  return token || extractBearerToken(request.headers.authorization);
}

export function extractBearerToken(
  authorizationHeader?: string | string[],
): string | null {
  if (typeof authorizationHeader !== 'string') return null;
  return authorizationHeader.startsWith('Bearer ')
    ? authorizationHeader.slice(7)
    : null;
}

export function parseCookieHeader(
  cookieHeader?: string,
): Record<string, string> {
  if (!cookieHeader) return {};

  return cookieHeader
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const separatorIndex = part.indexOf('=');
      if (separatorIndex <= 0) return acc;

      const key = decodeURIComponent(part.slice(0, separatorIndex).trim());
      const value = decodeURIComponent(part.slice(separatorIndex + 1).trim());
      acc[key] = value;
      return acc;
    }, {});
}

function resolveCookieSecure(cookieSecure?: string, nodeEnv?: string): boolean {
  const override = cookieSecure?.trim().toLowerCase();

  if (override === 'true') return true;
  if (override === 'false') return false;

  return nodeEnv === 'production';
}

function parseCookieMaxAge(expiresIn?: string): number | undefined {
  if (!expiresIn) return undefined;

  const value = expiresIn.trim().toLowerCase();
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return Number(value) * 1000;

  const match = value.match(/^(\d+)([smhd])$/);
  if (!match) return undefined;

  const amount = Number(match[1]);
  const unit = match[2];
  const secondsByUnit: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 60 * 60 * 24,
  };

  return amount * secondsByUnit[unit] * 1000;
}
