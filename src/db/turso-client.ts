import { createClient, Client } from '@libsql/client';

export function createDbClient(): Client {
  const url = process.env.TURSO_DATABASE_URL ?? 'file:local.db';
  const authToken = process.env.TURSO_AUTH_TOKEN;

  return createClient({ url, authToken });
}

export async function ensureUsersTable(client: Client): Promise<void> {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS users (
      cpf TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      email TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);
}
