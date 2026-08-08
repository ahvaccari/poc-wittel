import { Request, Response } from 'express';
import { UserService } from '../services/user-service';

export class UserController {
  constructor(private readonly service: UserService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const { cpf, nome, email } = req.body;
    const user = await this.service.createUser({ cpf, nome, email });
    res.status(201).json(user);
  };

  createBatch = async (req: Request, res: Response): Promise<void> => {
    const { users } = req.body;
    const created = await this.service.createUsers(users ?? []);
    res.status(201).json(created);
  };

  updateBatch = async (req: Request, res: Response): Promise<void> => {
    const { users } = req.body;
    const updated = await this.service.updateUsers(users ?? []);
    res.status(200).json(updated);
  };

  getAll = async (req: Request, res: Response): Promise<void> => {
    const users = await this.service.getUser();
    res.status(200).json(users);
  };

  getByCpf = async (req: Request, res: Response): Promise<void> => {
    const user = await this.service.getUserByCpf(String(req.params.cpf));
    res.status(200).json(user);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { nome, email } = req.body;
    const user = await this.service.updateUser(String(req.params.cpf), { nome, email });
    res.status(200).json(user);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteUser(String(req.params.cpf));
    res.status(204).send();
  };
}
