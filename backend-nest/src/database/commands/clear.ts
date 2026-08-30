import dataSource from '../data-source';

const TABLES = [
  'activities',
  'tasks',
  'board_members',
  'columns',
  'boards',
  'users',
];
const FORCE_FLAG = '--force';
const CONFIRM_ENV = 'CLEAR_DB_CONFIRM';
const CONFIRM_VALUE = 'YES';

function hasForceFlag(): boolean {
  return process.argv.includes(FORCE_FLAG);
}

function hasConfirmEnv(): boolean {
  return process.env[CONFIRM_ENV] === CONFIRM_VALUE;
}

async function main() {
  if (!hasForceFlag() && !hasConfirmEnv()) {
    console.error(
      '❌ Refusing to clear the database without explicit confirmation.',
    );
    console.error('');
    console.error('Use one of the following:');
    console.error(`  npm run db:clear`);
    console.error(
      `  ${CONFIRM_ENV}=${CONFIRM_VALUE} ts-node -r tsconfig-paths/register src/database/commands/clear.ts`,
    );
    console.error('');
    console.error(
      'This command truncates all application tables and restarts identities.',
    );
    process.exitCode = 1;
    return;
  }

  const ds = await dataSource.initialize();

  try {
    const tableList = TABLES.map((table) => `"${table}"`).join(', ');
    await ds.query(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`);

    console.log('✅ Database records cleared successfully.');
    console.log(`   Tables: ${TABLES.join(', ')}`);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('❌ Database clear failed:', message);
    process.exitCode = 1;
  } finally {
    await ds.destroy();
  }
}

void main();
