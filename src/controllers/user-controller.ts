import { Request, Response } from 'express';
import { UserService } from '../services/user-service';

export class UserController {
  constructor(private readonly service: UserService) {}

  create = (req: Request, res: Response): void => {
    const { cpf, nome, email } = req.body;
    const user = this.service.createUser({ cpf, nome, email });
    res.status(201).json(user);
  };

  getAll = (req: Request, res: Response): void => {
    const users = this.service.getUser();
    res.status(200).json(Array.from(users.values()));
  };

  getByCpf = (req: Request, res: Response): void => {
    const user = this.service.getUserByCpf(String(req.params.cpf));
    res.status(200).json(user);
  };

  update = (req: Request, res: Response): void => {
    const { nome, email } = req.body;
    const user = this.service.updateUser(String(req.params.cpf), { nome, email });
    res.status(200).json(user);
  };

  remove = (req: Request, res: Response): void => {
    this.service.deleteUser(String(req.params.cpf));
    res.status(204).send();
  };
}
