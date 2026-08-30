import * as fs from 'fs';
import * as path from 'path';
import dataSource from '../data-source';

async function main() {
  const ds = await dataSource.initialize();

  try {
    // Resolve schema.sql sibling from the project root
    // Both backend/ and backend-nest/ live under the same project root
    const schemaPath = path.resolve(
      __dirname,
      '../../../../backend/src/db/schema.sql',
    );
    const sql = fs.readFileSync(schemaPath, 'utf-8');
    await ds.query(sql);
    console.log('✅ Schema applied successfully.');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('❌ Schema init failed:', message);
    process.exitCode = 1;
  } finally {
    await ds.destroy();
  }
}

void main();
