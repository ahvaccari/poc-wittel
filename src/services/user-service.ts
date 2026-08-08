import { UserRepository } from '../repositories/user-repository';
import { User } from '../domain/user';
import { isValidCpf, normalizeCpf } from '../domain/cpf';
import { ValidationError, ConflictError, NotFoundError } from '../errors/app-errors';

export interface CreateUserInput {
  cpf: string;
  nome: string;
  email: string;
}

export interface UpdateUserInput {
  nome?: string;
  email?: string;
}

export interface BatchUpdateUserInput extends UpdateUserInput {
  cpf: string;
}

function assertValidCpf(cpf: string): string {
  const normalizedCpf = normalizeCpf(cpf);
  if (!isValidCpf(normalizedCpf)) {
    throw new ValidationError('CPF inválido.');
  }
  return normalizedCpf;
}

function assertNoDuplicateCpfs(cpfs: string[]): void {
  const seen = new Set<string>();
  for (const cpf of cpfs) {
    if (seen.has(cpf)) {
      throw new ValidationError(`CPF duplicado na lista: ${cpf}`);
    }
    seen.add(cpf);
  }
}

export class UserService {
  constructor(private readonly repository: UserRepository) {}

  async createUser(input: CreateUserInput): Promise<User> {
    const cpf = assertValidCpf(input.cpf);

    if (!input.nome?.trim()) {
      throw new ValidationError('Nome é obrigatório.');
    }
    if (!input.email?.trim()) {
      throw new ValidationError('Email é obrigatório.');
    }

    if (await this.repository.exists(cpf)) {
      throw new ConflictError('Já existe um usuário cadastrado com esse CPF.');
    }

    const now = new Date().toISOString();
    const user: User = {
      cpf,
      nome: input.nome,
      email: input.email,
      createdAt: now,
      updatedAt: now,
    };

    await this.repository.save(user);

    return user;
  }

  async createUsers(inputs: CreateUserInput[]): Promise<User[]> {
    if (inputs.length === 0) {
      throw new ValidationError('A lista de usuários não pode ser vazia.');
    }

    const normalized = inputs.map((input, index) => {
      let cpf: string;
      try {
        cpf = assertValidCpf(input.cpf);
      } catch {
        throw new ValidationError(`Usuário no índice ${index}: CPF inválido.`);
      }
      if (!input.nome?.trim()) {
        throw new ValidationError(`Usuário no índice ${index}: Nome é obrigatório.`);
      }
      if (!input.email?.trim()) {
        throw new ValidationError(`Usuário no índice ${index}: Email é obrigatório.`);
      }
      return { cpf, nome: input.nome, email: input.email };
    });

    assertNoDuplicateCpfs(normalized.map((user) => user.cpf));

    const existingUsers = await this.repository.findManyByCpf(normalized.map((user) => user.cpf));
    if (existingUsers.length > 0) {
      const existingCpfs = existingUsers.map((user) => user.cpf).join(', ');
      throw new ConflictError(`Já existem usuários cadastrados com os CPFs: ${existingCpfs}`);
    }

    const now = new Date().toISOString();
    const users: User[] = normalized.map((user) => ({ ...user, createdAt: now, updatedAt: now }));

    await this.repository.saveMany(users);

    return users;
  }

  async getUserByCpf(rawCpf: string): Promise<User> {
    const cpf = assertValidCpf(rawCpf);

    const user = await this.repository.findByCpf(cpf);
    if (!user) {
      throw new NotFoundError('Usuário não encontrado.');
    }

    return user;
  }

  async getUser(): Promise<User[]> {
    const users = await this.repository.findAll();
    if (users.length === 0) {
      throw new NotFoundError('Nenhum usuário não encontrado.');
    }

    return users;
  }

  async updateUser(rawCpf: string, input: UpdateUserInput): Promise<User> {
    const cpf = assertValidCpf(rawCpf);

    const existingUser = await this.repository.findByCpf(cpf);
    if (!existingUser) {
      throw new NotFoundError('Usuário não encontrado.');
    }

    const updatedUser: User = {
      ...existingUser,
      nome: input.nome ?? existingUser.nome,
      email: input.email ?? existingUser.email,
      updatedAt: new Date().toISOString(),
    };

    await this.repository.update(updatedUser);

    return updatedUser;
  }

  async updateUsers(inputs: BatchUpdateUserInput[]): Promise<User[]> {
    if (inputs.length === 0) {
      throw new ValidationError('A lista de usuários não pode ser vazia.');
    }

    const normalized = inputs.map((input, index) => {
      let cpf: string;
      try {
        cpf = assertValidCpf(input.cpf);
      } catch {
        throw new ValidationError(`Usuário no índice ${index}: CPF inválido.`);
      }
      return { cpf, nome: input.nome, email: input.email };
    });

    assertNoDuplicateCpfs(normalized.map((user) => user.cpf));

    const existingUsers = await this.repository.findManyByCpf(normalized.map((user) => user.cpf));
    const existingByCpf = new Map(existingUsers.map((user) => [user.cpf, user]));

    const missingCpfs = normalized.filter((user) => !existingByCpf.has(user.cpf)).map((user) => user.cpf);
    if (missingCpfs.length > 0) {
      throw new NotFoundError(`Usuários não encontrados para os CPFs: ${missingCpfs.join(', ')}`);
    }

    const now = new Date().toISOString();
    const updatedUsers = normalized.map((input) => {
      const existingUser = existingByCpf.get(input.cpf) as User;
      return {
        ...existingUser,
        nome: input.nome ?? existingUser.nome,
        email: input.email ?? existingUser.email,
        updatedAt: now,
      };
    });

    await this.repository.updateMany(updatedUsers);

    return updatedUsers;
  }

  async deleteUser(rawCpf: string): Promise<void> {
    const cpf = assertValidCpf(rawCpf);

    if (!(await this.repository.exists(cpf))) {
      throw new NotFoundError('Usuário não encontrado.');
    }

    await this.repository.delete(cpf);
  }
}
