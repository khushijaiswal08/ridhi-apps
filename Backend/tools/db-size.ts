/* READ-ONLY database size report.
 *   node --env-file=.env tools/db-size.ts
 * Prints total database size, the top 25 tables by total size, and the size of each schema.
 * Only SELECTs on pg_catalog, inside a READ ONLY transaction that is always rolled back. Writes nothing. */
import { pgFromEnv } from '../src/lib/pg.ts';
import { processEnv } from '../src/lib/env.ts';

const pg = pgFromEnv(processEnv);
if (!pg) { console.log('DATABASE_URL is not set in Backend/.env'); process.exit(1); }

const client = await pg.pool.connect();
let failed = false;
try {
  await client.query('BEGIN READ ONLY');
  await client.query("SET LOCAL statement_timeout = '30s'");
  const db = (await client.query(`SELECT current_database() AS name, pg_size_pretty(pg_database_size(current_database())) AS size`)).rows[0];
  console.log(`Database ${db.name}: ${db.size}\n`);

  const top = (await client.query(`
    SELECT n.nspname || '.' || c.relname AS "table",
           GREATEST(c.reltuples, 0)::bigint AS rows_estimate,
           pg_size_pretty(pg_total_relation_size(c.oid)) AS total,
           pg_size_pretty(pg_relation_size(c.oid)) AS table,
           pg_size_pretty(pg_indexes_size(c.oid)) AS indexes
      FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
     WHERE c.relkind IN ('r', 'p', 'm')
     ORDER BY pg_total_relation_size(c.oid) DESC
     LIMIT 25`)).rows;
  console.log('Top 25 tables by total size');
  console.table(top);

  const schemas = (await client.query(`
    SELECT n.nspname AS schema, count(*)::int AS tables,
           pg_size_pretty(sum(pg_total_relation_size(c.oid))::bigint) AS total
      FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
     WHERE c.relkind IN ('r', 'p', 'm')
     GROUP BY n.nspname
     ORDER BY sum(pg_total_relation_size(c.oid)) DESC`)).rows;
  console.log('Size by schema');
  console.table(schemas);
} catch (e) {
  failed = true;
  console.error('db-size failed: ' + String((e as Error).message).slice(0, 200));
} finally {
  try { await client.query('ROLLBACK'); } catch { /* connection gone */ }
  client.release();
  await pg.close();
}
process.exit(failed ? 1 : 0);
