import { existsSync, readFileSync } from 'node:fs';
import type { TlsOptions } from 'node:tls';

export const DEFAULT_CA_PATH = '/app/certs/ca.pem';

export function resolvePostgresSslConfig(): TlsOptions | false {
  const databaseUrl = process.env.DATABASE_URL;
  const caPath = process.env.PG_SSL_CA_PATH || DEFAULT_CA_PATH;

  if (existsSync(caPath)) {
    return {
      ca: readFileSync(caPath, 'utf8'),
      rejectUnauthorized: true,
    };
  }

  return process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : databaseUrl?.includes('sslmode=require')
      ? { rejectUnauthorized: false }
      : false;
}
