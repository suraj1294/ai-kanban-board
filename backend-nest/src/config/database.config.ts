import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { resolvePostgresSslConfig } from './postgres-ssl.config';
import { resolvePostgresUrl } from './resolvePostgresUrl';

export const databaseConfig = (): TypeOrmModuleOptions => {
  const ssl = resolvePostgresSslConfig();

  return {
    type: 'postgres',
    url: resolvePostgresUrl(),
    autoLoadEntities: true,
    synchronize: false,
    ssl,
    extra: {
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ...(ssl ? { ssl } : {}),
    },
  };
};
