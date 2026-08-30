import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from 'dotenv';
import { User } from './entities/user.entity';
import { Board } from './entities/board.entity';
import { BoardMember } from './entities/board-member.entity';
import { BoardColumn } from './entities/board-column.entity';
import { Task } from './entities/task.entity';
import { Activity } from './entities/activity.entity';
import { resolvePostgresSslConfig } from '../config/postgres-ssl.config';
import { resolvePostgresUrl } from 'src/config/resolvePostgresUrl';

config();

const ssl = resolvePostgresSslConfig();

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  url: resolvePostgresUrl(),
  synchronize: false,
  entities: [User, Board, BoardMember, BoardColumn, Task, Activity],
  ssl,
  extra: {
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ...(ssl ? { ssl } : {}),
  },
};

const dataSource = new DataSource(dataSourceOptions);
export default dataSource;
