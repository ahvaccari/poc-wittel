import { Router } from 'express';
import { UserController } from '../controllers/user-controller';
import { UserService } from '../services/user-service';

export function createUserRouter(service: UserService): Router {
  const controller = new UserController(service);
  const router = Router();

  router.post('/users', controller.create);
  router.post('/users/batch', controller.createBatch);
  router.get('/users', controller.getAll);
  router.get('/users/:cpf', controller.getByCpf);
  router.put('/users/batch', controller.updateBatch);
  router.put('/users/:cpf', controller.update);
  router.delete('/users/:cpf', controller.remove);

  return router;
}
