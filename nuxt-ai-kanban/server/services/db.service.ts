import { existsSync, readFileSync } from 'node:fs'
import pg from 'pg'
import type { PoolClient, QueryResultRow } from 'pg'
import { ApiError } from '../utils/api-error'

const { Pool } = pg
const DEFAULT_CA_PATH = '/app/certs/ca.pem'

let pool: pg.Pool | null = null

export function getDbPool() {
  const config = useRuntimeConfig()
  const connectionString = config.databaseUrl || process.env.DATABASE_URL || process.env.NUXT_DATABASE_URL || ''

  if (!connectionString) {
    throw new ApiError(500, 'DATABASE_URL is not configured')
  }

  pool ??= new Pool({
    connectionString: resolvePostgresUrl(connectionString),
    ssl: resolvePostgresSslConfig(connectionString),
  })

  return pool
}

export async function queryMany<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  const result = await getDbPool().query<T>(text, params)
  return result.rows
}

export async function queryOne<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await queryMany<T>(text, params)
  return rows[0] ?? null
}

function resolvePostgresSslConfig(connectionString: string): pg.PoolConfig['ssl'] {
  const caPath = process.env.PG_SSL_CA_PATH || DEFAULT_CA_PATH

  if (existsSync(caPath)) {
    return {
      ca: readFileSync(caPath, 'utf8'),
      rejectUnauthorized: true,
    }
  }

  if (process.env.NODE_ENV === 'production') return { rejectUnauthorized: false }
  return connectionString.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined
}

function resolvePostgresUrl(connectionString: string): string {
  if (!shouldStripSslMode(connectionString)) return connectionString

  try {
    const url = new URL(connectionString)
    url.searchParams.delete('sslmode')
    return url.toString()
  } catch {
    return connectionString
      .replace(/([?&])sslmode=[^&]*(&|$)/i, (_match, prefix, suffix) => {
        if (prefix === '?' && suffix === '&') return '?'
        if (prefix === '&' && suffix === '&') return '&'
        return ''
      })
      .replace(/[?&]$/, '')
  }
}

function shouldStripSslMode(connectionString: string): boolean {
  const caPath = process.env.PG_SSL_CA_PATH || DEFAULT_CA_PATH
  return existsSync(caPath) || process.env.NODE_ENV === 'production' || connectionString.includes('sslmode=require')
}

export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getDbPool().connect()

  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
