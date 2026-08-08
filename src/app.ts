import express, { Express, NextFunction, Request, Response } from 'express';
import { createUserRouter } from './routes/user-routes';
import { UserService } from './services/user-service';
import { UserRepository } from './repositories/user-repository';
import { createDbClient, ensureUsersTable } from './db/turso-client';
import { ValidationError, ConflictError, NotFoundError } from './errors/app-errors';

function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ValidationError) {
    res.status(400).json({ message: err.message });
    return;
  }
  if (err instanceof ConflictError) {
    res.status(409).json({ message: err.message });
    return;
  }
  if (err instanceof NotFoundError) {
    res.status(404).json({ message: err.message });
    return;
  }

  res.status(500).json({ message: 'Erro interno do servidor.' });
}

export async function createApp(): Promise<Express> {
  const app = express();
  app.use(express.json());

  const client = createDbClient();
  await ensureUsersTable(client);

  const repository = new UserRepository(client);
  const service = new UserService(repository);
  app.use(createUserRouter(service));

  app.use(errorHandler);

  return app;
}
