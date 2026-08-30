import { existsSync } from 'fs';
import { DEFAULT_CA_PATH } from './postgres-ssl.config';

export function resolvePostgresUrl(): string | undefined {
  const databaseUrl = process.env.DATABASE_URL;
  const caPath = process.env.PG_SSL_CA_PATH || DEFAULT_CA_PATH;

  if (!databaseUrl) {
    return databaseUrl;
  }

  if (!existsSync(caPath)) {
    return databaseUrl;
  }

  try {
    const url = new URL(databaseUrl);
    url.searchParams.delete('sslmode');
    return url.toString();
  } catch {
    return databaseUrl
      .replace(/([?&])sslmode=[^&]*(&|$)/i, (_match, prefix, suffix) => {
        if (prefix === '?' && suffix === '&') return '?';
        if (prefix === '&' && suffix === '&') return '&';
        return '';
      })
      .replace(/[?&]$/, '');
  }
}
