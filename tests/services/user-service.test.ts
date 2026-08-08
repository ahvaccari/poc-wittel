import { UserService } from '../../src/services/user-service';
import { InMemoryUserRepository } from '../../src/repositories/user-repository';
import { ValidationError, ConflictError, NotFoundError } from '../../src/errors/app-errors';

const VALID_CPF = '52998224725';

function buildService() {
  const repository = new InMemoryUserRepository();
  const service = new UserService(repository);
  return { repository, service };
}

describe('UserService', () => {
  describe('createUser', () => {
    it('cria e retorna o usuário com timestamps quando os dados são válidos', () => {
      const { service } = buildService();

      const user = service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      expect(user.cpf).toBe(VALID_CPF);
      expect(user.nome).toBe('Maria Silva');
      expect(user.email).toBe('maria@example.com');
      expect(user.createdAt).toEqual(expect.any(String));
      expect(user.updatedAt).toBe(user.createdAt);
    });

    it('lança ValidationError quando o CPF é inválido', () => {
      const { service } = buildService();

      expect(() =>
        service.createUser({ cpf: '11111111111', nome: 'Maria Silva', email: 'maria@example.com' }),
      ).toThrow(ValidationError);
    });

    it('lança ValidationError quando nome ou email estão vazios', () => {
      const { service } = buildService();

      expect(() => service.createUser({ cpf: VALID_CPF, nome: '', email: 'maria@example.com' })).toThrow(
        ValidationError,
      );
      expect(() => service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: '' })).toThrow(
        ValidationError,
      );
    });

    it('lança ConflictError quando o CPF já está cadastrado', () => {
      const { service } = buildService();
      service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      expect(() =>
        service.createUser({ cpf: VALID_CPF, nome: 'Outra Pessoa', email: 'outra@example.com' }),
      ).toThrow(ConflictError);
    });
  });

  describe('getUserByCpf', () => {
    it('retorna o usuário cadastrado', () => {
      const { service } = buildService();
      service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      const user = service.getUserByCpf(VALID_CPF);

      expect(user.nome).toBe('Maria Silva');
    });

    it('lança NotFoundError quando o CPF não está cadastrado', () => {
      const { service } = buildService();

      expect(() => service.getUserByCpf(VALID_CPF)).toThrow(NotFoundError);
    });

    it('lança ValidationError quando o CPF é inválido', () => {
      const { service } = buildService();

      expect(() => service.getUserByCpf('123')).toThrow(ValidationError);
    });
  });

  describe('updateUser', () => {
    it('atualiza os campos informados e o updatedAt', () => {
      jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00.000Z') });
      const { service } = buildService();
      const created = service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      jest.setSystemTime(new Date('2026-01-02T00:00:00.000Z'));
      const updated = service.updateUser(VALID_CPF, { nome: 'Maria Souza' });
      jest.useRealTimers();

      expect(updated.nome).toBe('Maria Souza');
      expect(updated.email).toBe('maria@example.com');
      expect(updated.createdAt).toBe(created.createdAt);
      expect(updated.updatedAt).not.toBe(created.updatedAt);
    });

    it('lança NotFoundError quando o CPF não está cadastrado', () => {
      const { service } = buildService();

      expect(() => service.updateUser(VALID_CPF, { nome: 'Maria Souza' })).toThrow(NotFoundError);
    });

    it('lança ValidationError quando o CPF é inválido', () => {
      const { service } = buildService();

      expect(() => service.updateUser('123', { nome: 'Maria Souza' })).toThrow(ValidationError);
    });
  });

  describe('deleteUser', () => {
    it('remove um usuário existente', () => {
      const { service } = buildService();
      service.createUser({ cpf: VALID_CPF, nome: 'Maria Silva', email: 'maria@example.com' });

      service.deleteUser(VALID_CPF);

      expect(() => service.getUserByCpf(VALID_CPF)).toThrow(NotFoundError);
    });

    it('lança NotFoundError quando o CPF não está cadastrado', () => {
      const { service } = buildService();

      expect(() => service.deleteUser(VALID_CPF)).toThrow(NotFoundError);
    });

    it('lança ValidationError quando o CPF é inválido', () => {
      const { service } = buildService();

      expect(() => service.deleteUser('123')).toThrow(ValidationError);
    });
  });
});
