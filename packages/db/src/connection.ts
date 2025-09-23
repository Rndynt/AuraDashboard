import { drizzle } from 'drizzle-orm/postgres-js';
import { sql } from 'drizzle-orm';
import postgres from 'postgres';
import * as schema from './schema';

// Use environment variables - fail fast if not set
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set');
}

const client = postgres(DATABASE_URL, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
});

export const db = drizzle(client, { schema });

export async function withTransaction<T>(
  fn: (tx: any) => Promise<T>,
  tenantId?: string
): Promise<T> {
  return await db.transaction(async (tx) => {
    if (tenantId) {
      await tx.execute(sql.raw(`SET LOCAL app.tenant_id = '${tenantId}'`));
    }
    return await fn(tx);
  });
}

export { sql };
