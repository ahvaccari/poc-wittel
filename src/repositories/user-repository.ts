import { Client, Row } from '@libsql/client';
import { User } from '../domain/user';

function rowToUser(row: Row): User {
  return {
    cpf: String(row.cpf),
    nome: String(row.nome),
    email: String(row.email),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export class UserRepository {
  constructor(private readonly client: Client) {}

  async save(user: User): Promise<void> {
    await this.client.execute({
      sql: 'INSERT INTO users (cpf, nome, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      args: [user.cpf, user.nome, user.email, user.createdAt, user.updatedAt],
    });
  }

  async findByCpf(cpf: string): Promise<User | undefined> {
    const result = await this.client.execute({
      sql: 'SELECT * FROM users WHERE cpf = ?',
      args: [cpf],
    });

    return result.rows[0] ? rowToUser(result.rows[0]) : undefined;
  }

  async findAll(): Promise<User[]> {
    const result = await this.client.execute('SELECT * FROM users');
    return result.rows.map(rowToUser);
  }

  async exists(cpf: string): Promise<boolean> {
    const result = await this.client.execute({
      sql: 'SELECT 1 FROM users WHERE cpf = ? LIMIT 1',
      args: [cpf],
    });

    return result.rows.length > 0;
  }

  async update(user: User): Promise<void> {
    await this.client.execute({
      sql: 'UPDATE users SET nome = ?, email = ?, updated_at = ? WHERE cpf = ?',
      args: [user.nome, user.email, user.updatedAt, user.cpf],
    });
  }

  async delete(cpf: string): Promise<void> {
    await this.client.execute({
      sql: 'DELETE FROM users WHERE cpf = ?',
      args: [cpf],
    });
  }

  async findManyByCpf(cpfs: string[]): Promise<User[]> {
    if (cpfs.length === 0) {
      return [];
    }

    const placeholders = cpfs.map(() => '?').join(', ');
    const result = await this.client.execute({
      sql: `SELECT * FROM users WHERE cpf IN (${placeholders})`,
      args: cpfs,
    });

    return result.rows.map(rowToUser);
  }

  async saveMany(users: User[]): Promise<void> {
    if (users.length === 0) {
      return;
    }

    await this.client.batch(
      users.map((user) => ({
        sql: 'INSERT INTO users (cpf, nome, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        args: [user.cpf, user.nome, user.email, user.createdAt, user.updatedAt],
      })),
      'write',
    );
  }

  async updateMany(users: User[]): Promise<void> {
    if (users.length === 0) {
      return;
    }

    await this.client.batch(
      users.map((user) => ({
        sql: 'UPDATE users SET nome = ?, email = ?, updated_at = ? WHERE cpf = ?',
        args: [user.nome, user.email, user.updatedAt, user.cpf],
      })),
      'write',
    );
  }
}
