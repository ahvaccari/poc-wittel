import { User } from '../domain/user';

export class InMemoryUserRepository {
  private readonly usersByCpf = new Map<string, User>();

  save(user: User): void {
    this.usersByCpf.set(user.cpf, user);
  }

  findByCpf(cpf: string): User | undefined {
    return this.usersByCpf.get(cpf);
  }

  findAll(): Map<string, User> {
    return this.usersByCpf;
  }

  exists(cpf: string): boolean {
    return this.usersByCpf.has(cpf);
  }

  update(user: User): void {
    this.usersByCpf.set(user.cpf, user);
  }

  delete(cpf: string): void {
    this.usersByCpf.delete(cpf);
  }
}
