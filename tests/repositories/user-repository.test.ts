import { InMemoryUserRepository } from '../../src/repositories/user-repository';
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

describe('InMemoryUserRepository', () => {
  it('salva um usuário e permite buscá-lo pelo CPF', () => {
    const repository = new InMemoryUserRepository();
    const user = buildUser();

    repository.save(user);

    expect(repository.findByCpf(user.cpf)).toEqual(user);
  });

  it('retorna undefined ao buscar um CPF que não existe', () => {
    const repository = new InMemoryUserRepository();

    expect(repository.findByCpf('52998224725')).toBeUndefined();
  });

  it('exists informa corretamente se o CPF já está cadastrado', () => {
    const repository = new InMemoryUserRepository();
    const user = buildUser();

    expect(repository.exists(user.cpf)).toBe(false);

    repository.save(user);

    expect(repository.exists(user.cpf)).toBe(true);
  });

  it('update sobrescreve os dados de um usuário existente', () => {
    const repository = new InMemoryUserRepository();
    const user = buildUser();
    repository.save(user);

    const updatedUser = buildUser({ nome: 'Maria Souza', updatedAt: '2026-02-01T00:00:00.000Z' });
    repository.update(updatedUser);

    expect(repository.findByCpf(user.cpf)).toEqual(updatedUser);
  });

  it('delete remove o usuário do repositório', () => {
    const repository = new InMemoryUserRepository();
    const user = buildUser();
    repository.save(user);

    repository.delete(user.cpf);

    expect(repository.findByCpf(user.cpf)).toBeUndefined();
    expect(repository.exists(user.cpf)).toBe(false);
  });

  it('cada instância do repositório mantém seu próprio estado', () => {
    const repositoryA = new InMemoryUserRepository();
    const repositoryB = new InMemoryUserRepository();

    repositoryA.save(buildUser());

    expect(repositoryB.findByCpf('52998224725')).toBeUndefined();
  });
});
