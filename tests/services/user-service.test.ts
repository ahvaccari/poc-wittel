import { createClient } from '@libsql/client';
import { ensureUsersTable } from '../../src/db/turso-client';
import { UserService } from '../../src/services/user-service';
import { UserRepository } from '../../src/repositories/user-repository';
import { ValidationError, ConflictError, NotFoundError } from '../../src/errors/app-errors';

const VALID_CPF = '52998224725';
const OTHER_VALID_CPF = '11144477735';

async function buildService() {
  const client = createClient({ url: ':memory:' });
  await ensureUsersTable(client);
  const repository = new UserRepository(client);
  const service = new UserService(repository);
  return { repository, service };
}

describe('UserService', () => {
  describe('createUser', () => {
    it('cria e retorna o usuário com timestamps quando os dados são válidos', async () => {
      const { service } = await buildService();

      const user = await service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      expect(user.cpf).toBe(VALID_CPF);
      expect(user.nome).toBe('Maria Silva');
      expect(user.email).toBe('maria@example.com');
      expect(user.createdAt).toEqual(expect.any(String));
      expect(user.updatedAt).toBe(user.createdAt);
    });

    it('lança ValidationError quando o CPF é inválido', async () => {
      const { service } = await buildService();

      await expect(
        service.createUser({ cpf: '11111111111', nome: 'Maria Silva', email: 'maria@example.com' }),
      ).rejects.toThrow(ValidationError);
    });

    it('lança ValidationError quando nome ou email estão vazios', async () => {
      const { service } = await buildService();

      await expect(
        service.createUser({ cpf: VALID_CPF, nome: '', email: 'maria@example.com' }),
      ).rejects.toThrow(ValidationError);
      await expect(
        service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: '' }),
      ).rejects.toThrow(ValidationError);
    });

    it('lança ConflictError quando o CPF já está cadastrado', async () => {
      const { service } = await buildService();
      await service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      await expect(
        service.createUser({ cpf: VALID_CPF, nome: 'Outra Pessoa', email: 'outra@example.com' }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('createUsers', () => {
    it('cria múltiplos usuários de uma vez', async () => {
      const { service } = await buildService();

      const users = await service.createUsers([
        { cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' },
        { cpf: OTHER_VALID_CPF, nome: 'João Souza', email: 'joao@example.com' },
      ]);

      expect(users).toHaveLength(2);
      expect(await service.getUserByCpf(VALID_CPF)).toMatchObject({ nome: 'Maria Silva' });
      expect(await service.getUserByCpf(OTHER_VALID_CPF)).toMatchObject({ nome: 'João Souza' });
    });

    it('lança ValidationError quando a lista está vazia', async () => {
      const { service } = await buildService();

      await expect(service.createUsers([])).rejects.toThrow(ValidationError);
    });

    it('lança ValidationError quando algum item é inválido', async () => {
      const { service } = await buildService();

      await expect(
        service.createUsers([
          { cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' },
          { cpf: '11111111111', nome: 'Inválido', email: 'invalido@example.com' },
        ]),
      ).rejects.toThrow(ValidationError);
    });

    it('lança ValidationError quando há CPF duplicado na lista', async () => {
      const { service } = await buildService();

      await expect(
        service.createUsers([
          { cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' },
          { cpf: VALID_CPF, nome: 'Outra Maria', email: 'outra@example.com' },
        ]),
      ).rejects.toThrow(ValidationError);
    });

    it('lança ConflictError quando algum CPF já está cadastrado e não grava nenhum usuário', async () => {
      const { service } = await buildService();
      await service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      await expect(
        service.createUsers([
          { cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' },
          { cpf: OTHER_VALID_CPF, nome: 'João Souza', email: 'joao@example.com' },
        ]),
      ).rejects.toThrow(ConflictError);

      await expect(service.getUserByCpf(OTHER_VALID_CPF)).rejects.toThrow(NotFoundError);
    });
  });

  describe('getUserByCpf', () => {
    it('retorna o usuário cadastrado', async () => {
      const { service } = await buildService();
      await service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      const user = await service.getUserByCpf(VALID_CPF);

      expect(user.nome).toBe('Maria Silva');
    });

    it('lança NotFoundError quando o CPF não está cadastrado', async () => {
      const { service } = await buildService();

      await expect(service.getUserByCpf(VALID_CPF)).rejects.toThrow(NotFoundError);
    });

    it('lança ValidationError quando o CPF é inválido', async () => {
      const { service } = await buildService();

      await expect(service.getUserByCpf('123')).rejects.toThrow(ValidationError);
    });
  });

  describe('updateUser', () => {
    it('atualiza os campos informados e o updatedAt', async () => {
      jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00.000Z') });
      const { service } = await buildService();
      const created = await service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      jest.setSystemTime(new Date('2026-01-02T00:00:00.000Z'));
      const updated = await service.updateUser(VALID_CPF, { nome: 'Maria Souza' });
      jest.useRealTimers();

      expect(updated.nome).toBe('Maria Souza');
      expect(updated.email).toBe('maria@example.com');
      expect(updated.createdAt).toBe(created.createdAt);
      expect(updated.updatedAt).not.toBe(created.updatedAt);
    });

    it('lança NotFoundError quando o CPF não está cadastrado', async () => {
      const { service } = await buildService();

      await expect(service.updateUser(VALID_CPF, { nome: 'Maria Souza' })).rejects.toThrow(NotFoundError);
    });

    it('lança ValidationError quando o CPF é inválido', async () => {
      const { service } = await buildService();

      await expect(service.updateUser('123', { nome: 'Maria Souza' })).rejects.toThrow(ValidationError);
    });
  });

  describe('updateUsers', () => {
    it('atualiza múltiplos usuários de uma vez', async () => {
      const { service } = await buildService();
      await service.createUsers([
        { cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' },
        { cpf: OTHER_VALID_CPF, nome: 'João Souza', email: 'joao@example.com' },
      ]);

      const updated = await service.updateUsers([
        { cpf: VALID_CPF, nome: 'Maria Souza' },
        { cpf: OTHER_VALID_CPF, email: 'joao.souza@example.com' },
      ]);

      expect(updated).toHaveLength(2);
      expect(await service.getUserByCpf(VALID_CPF)).toMatchObject({ nome: 'Maria Souza' });
      expect(await service.getUserByCpf(OTHER_VALID_CPF)).toMatchObject({ email: 'joao.souza@example.com' });
    });

    it('lança ValidationError quando a lista está vazia', async () => {
      const { service } = await buildService();

      await expect(service.updateUsers([])).rejects.toThrow(ValidationError);
    });

    it('lança ValidationError quando há CPF duplicado na lista', async () => {
      const { service } = await buildService();
      await service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      await expect(
        service.updateUsers([
          { cpf: VALID_CPF, nome: 'Maria Souza' },
          { cpf: VALID_CPF, nome: 'Outra Maria' },
        ]),
      ).rejects.toThrow(ValidationError);
    });

    it('lança NotFoundError quando algum CPF não está cadastrado e não altera nenhum usuário', async () => {
      const { service } = await buildService();
      await service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      await expect(
        service.updateUsers([
          { cpf: VALID_CPF, nome: 'Maria Souza' },
          { cpf: OTHER_VALID_CPF, nome: 'João Souza' },
        ]),
      ).rejects.toThrow(NotFoundError);

      expect(await service.getUserByCpf(VALID_CPF)).toMatchObject({ nome: 'Maria Silva' });
    });
  });

  describe('deleteUser', () => {
    it('remove um usuário existente', async () => {
      const { service } = await buildService();
      await service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      await service.deleteUser(VALID_CPF);

      await expect(service.getUserByCpf(VALID_CPF)).rejects.toThrow(NotFoundError);
    });

    it('lança NotFoundError quando o CPF não está cadastrado', async () => {
      const { service } = await buildService();

      await expect(service.deleteUser(VALID_CPF)).rejects.toThrow(NotFoundError);
    });

    it('lança ValidationError quando o CPF é inválido', async () => {
      const { service } = await buildService();

      await expect(service.deleteUser('123')).rejects.toThrow(ValidationError);
    });
  });
});
