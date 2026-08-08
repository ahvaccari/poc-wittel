import { InMemoryUserRepository } from '../repositories/user-repository';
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

function assertValidCpf(cpf: string): string {
  const normalizedCpf = normalizeCpf(cpf);
  if (!isValidCpf(normalizedCpf)) {
    throw new ValidationError('CPF inválido.');
  }
  return normalizedCpf;
}

export class UserService {
  constructor(private readonly repository: InMemoryUserRepository) {}

  createUser(input: CreateUserInput): User {
    const cpf = assertValidCpf(input.cpf);

    if (!input.nome?.trim()) {
      throw new ValidationError('Nome é obrigatório.');
    }
    if (!input.email?.trim()) {
      throw new ValidationError('Email é obrigatório.');
    }

    if (this.repository.exists(cpf)) {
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

    this.repository.save(user);

    return user;
  }

  getUserByCpf(rawCpf: string): User {
    const cpf = assertValidCpf(rawCpf);

    const user = this.repository.findByCpf(cpf);
    if (!user) {
      throw new NotFoundError('Usuário não encontrado.');
    }

    return user;
  }

  getUser(): Map<string, User> {
    const users = this.repository.findAll();
    if (users.size == 0) {
      throw new NotFoundError('Nenhum usuário não encontrado.');
    }

    return users;
  }

  updateUser(rawCpf: string, input: UpdateUserInput): User {
    const cpf = assertValidCpf(rawCpf);

    const existingUser = this.repository.findByCpf(cpf);
    if (!existingUser) {
      throw new NotFoundError('Usuário não encontrado.');
    }

    const updatedUser: User = {
      ...existingUser,
      nome: input.nome ?? existingUser.nome,
      email: input.email ?? existingUser.email,
      updatedAt: new Date().toISOString(),
    };

    this.repository.update(updatedUser);

    return updatedUser;
  }

  deleteUser(rawCpf: string): void {
    const cpf = assertValidCpf(rawCpf);

    if (!this.repository.exists(cpf)) {
      throw new NotFoundError('Usuário não encontrado.');
    }

    this.repository.delete(cpf);
  }
}
