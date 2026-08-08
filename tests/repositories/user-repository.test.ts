import { createClient } from '@libsql/client';
import { ensureUsersTable } from '../../src/db/turso-client';
import { UserRepository } from '../../src/repositories/user-repository';
import { User } from '../../src/domain/user';

function buildUser(overrides: Partial<User> = {}): User {
  return {
    cpf: '52998224725',
    nome: 'Maria Silva',
    email: 'maria@example.com',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

async function buildRepository(): Promise<UserRepository> {
  const client = createClient({ url: ':memory:' });
  await ensureUsersTable(client);
  return new UserRepository(client);
}

describe('UserRepository', () => {
  it('salva um usuário e permite buscá-lo pelo CPF', async () => {
    const repository = await buildRepository();
    const user = buildUser();

    await repository.save(user);

    expect(await repository.findByCpf(user.cpf)).toEqual(user);
  });

  it('retorna undefined ao buscar um CPF que não existe', async () => {
    const repository = await buildRepository();

    expect(await repository.findByCpf('52998224725')).toBeUndefined();
  });

  it('exists informa corretamente se o CPF já está cadastrado', async () => {
    const repository = await buildRepository();
    const user = buildUser();

    expect(await repository.exists(user.cpf)).toBe(false);

    await repository.save(user);

    expect(await repository.exists(user.cpf)).toBe(true);
  });

  it('update sobrescreve os dados de um usuário existente', async () => {
    const repository = await buildRepository();
    const user = buildUser();
    await repository.save(user);

    const updatedUser = buildUser({ nome: 'Maria Souza', updatedAt: '2026-02-01T00:00:00.000Z' });
    await repository.update(updatedUser);

    expect(await repository.findByCpf(user.cpf)).toEqual(updatedUser);
  });

  it('delete remove o usuário do repositório', async () => {
    const repository = await buildRepository();
    const user = buildUser();
    await repository.save(user);

    await repository.delete(user.cpf);

    expect(await repository.findByCpf(user.cpf)).toBeUndefined();
    expect(await repository.exists(user.cpf)).toBe(false);
  });

  it('cada instância do repositório mantém seu próprio estado', async () => {
    const repositoryA = await buildRepository();
    const repositoryB = await buildRepository();

    await repositoryA.save(buildUser());

    expect(await repositoryB.findByCpf('52998224725')).toBeUndefined();
  });

  describe('findManyByCpf', () => {
    it('retorna apenas os usuários encontrados para os CPFs informados', async () => {
      const repository = await buildRepository();
      const userA = buildUser();
      const userB = buildUser({ cpf: '11144477735', nome: 'João Souza' });
      await repository.save(userA);
      await repository.save(userB);

      const found = await repository.findManyByCpf([userA.cpf, userB.cpf, '00000000000']);

      expect(found).toEqual(expect.arrayContaining([userA, userB]));
      expect(found).toHaveLength(2);
    });

    it('retorna lista vazia quando nenhum CPF é informado', async () => {
      const repository = await buildRepository();

      expect(await repository.findManyByCpf([])).toEqual([]);
    });
  });

  describe('saveMany', () => {
    it('salva múltiplos usuários de uma vez', async () => {
      const repository = await buildRepository();
      const userA = buildUser();
      const userB = buildUser({ cpf: '11144477735', nome: 'João Souza' });

      await repository.saveMany([userA, userB]);

      expect(await repository.findByCpf(userA.cpf)).toEqual(userA);
      expect(await repository.findByCpf(userB.cpf)).toEqual(userB);
    });
  });

  describe('updateMany', () => {
    it('atualiza múltiplos usuários de uma vez', async () => {
      const repository = await buildRepository();
      const userA = buildUser();
      const userB = buildUser({ cpf: '11144477735', nome: 'João Souza' });
      await repository.saveMany([userA, userB]);

      const updatedUserA = buildUser({ nome: 'Maria Souza', updatedAt: '2026-02-01T00:00:00.000Z' });
      const updatedUserB = buildUser({
        cpf: '11144477735',
        nome: 'João Silva',
        updatedAt: '2026-02-01T00:00:00.000Z',
      });
      await repository.updateMany([updatedUserA, updatedUserB]);

      expect(await repository.findByCpf(userA.cpf)).toEqual(updatedUserA);
      expect(await repository.findByCpf(userB.cpf)).toEqual(updatedUserB);
    });
  });
});
