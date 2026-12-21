import '../server/local-runtime.mjs';
import {readFileSync} from 'node:fs';

// Run the same hosting and purchase schema in the disposable SQLite account tests.
export async function installHostingFixture(db) {
  const sql=readFileSync(new URL('../server/postgres/hosting-orders.sql',import.meta.url),'utf8');
  for (const statement of sql.replaceAll('studio.','').split(';')) {
    if (statement.trim()) await db.run(statement);
  }
}
