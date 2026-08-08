import request from 'supertest';
import { createApp } from '../../src/app';

const VALID_CPF = '52998224725';
const OTHER_VALID_CPF = '11144477735';

function validUserPayload(overrides: Record<string, unknown> = {}) {
  return {
    cpf: VALID_CPF,
    nome: 'Maria Silva',
    email: 'maria@example.com',
    ...overrides,
  };
}

describe('User routes', () => {
  describe('POST /users', () => {
    it('cria um usuário e retorna 201', async () => {
      const app = await createApp();

      const response = await request(app).post('/users').send(validUserPayload());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        cpf: VALID_CPF,
        nome: 'Maria Silva',
        email: 'maria@example.com',
      });
    });

    it('retorna 400 quando o CPF é inválido', async () => {
      const app = await createApp();

      const response = await request(app).post('/users').send(validUserPayload({ cpf: '11111111111' }));

      expect(response.status).toBe(400);
    });

    it('retorna 400 quando falta o nome', async () => {
      const app = await createApp();

      const response = await request(app).post('/users').send(validUserPayload({ nome: '' }));

      expect(response.status).toBe(400);
    });

    it('retorna 409 quando o CPF já está cadastrado', async () => {
      const app = await createApp();
      await request(app).post('/users').send(validUserPayload());

      const response = await request(app).post('/users').send(validUserPayload());

      expect(response.status).toBe(409);
    });
  });

  describe('POST /users/batch', () => {
    it('cria múltiplos usuários e retorna 201', async () => {
      const app = await createApp();

      const response = await request(app)
        .post('/users/batch')
        .send({
          users: [
            validUserPayload(),
            validUserPayload({ cpf: OTHER_VALID_CPF, nome: 'João Souza', email: 'joao@example.com' }),
          ],
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveLength(2);
    });

    it('retorna 400 quando a lista está vazia', async () => {
      const app = await createApp();

      const response = await request(app).post('/users/batch').send({ users: [] });

      expect(response.status).toBe(400);
    });

    it('retorna 409 quando algum CPF da lista já está cadastrado', async () => {
      const app = await createApp();
      await request(app).post('/users').send(validUserPayload());

      const response = await request(app)
        .post('/users/batch')
        .send({
          users: [
            validUserPayload(),
            validUserPayload({ cpf: OTHER_VALID_CPF, nome: 'João Souza', email: 'joao@example.com' }),
          ],
        });

      expect(response.status).toBe(409);
    });
  });

  describe('GET /users/:cpf', () => {
    it('retorna o usuário cadastrado com 200', async () => {
      const app = await createApp();
      await request(app).post('/users').send(validUserPayload());

      const response = await request(app).get(`/users/${VALID_CPF}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ cpf: VALID_CPF, nome: 'Maria Silva' });
    });

    it('retorna 404 quando o usuário não existe', async () => {
      const app = await createApp();

      const response = await request(app).get(`/users/${OTHER_VALID_CPF}`);

      expect(response.status).toBe(404);
    });

    it('retorna 400 quando o CPF é malformado', async () => {
      const app = await createApp();

      const response = await request(app).get('/users/123');

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /users/:cpf', () => {
    it('atualiza o usuário e retorna 200', async () => {
      const app = await createApp();
      await request(app).post('/users').send(validUserPayload());

      const response = await request(app).put(`/users/${VALID_CPF}`).send({ nome: 'Maria Souza' });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ cpf: VALID_CPF, nome: 'Maria Souza' });
    });

    it('retorna 404 quando o usuário não existe', async () => {
      const app = await createApp();

      const response = await request(app).put(`/users/${VALID_CPF}`).send({ nome: 'Maria Souza' });

      expect(response.status).toBe(404);
    });

    it('retorna 400 quando o CPF é malformado', async () => {
      const app = await createApp();

      const response = await request(app).put('/users/123').send({ nome: 'Maria Souza' });

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /users/batch', () => {
    it('atualiza múltiplos usuários e retorna 200', async () => {
      const app = await createApp();
      await request(app)
        .post('/users/batch')
        .send({
          users: [
            validUserPayload(),
            validUserPayload({ cpf: OTHER_VALID_CPF, nome: 'João Souza', email: 'joao@example.com' }),
          ],
        });

      const response = await request(app)
        .put('/users/batch')
        .send({
          users: [
            { cpf: VALID_CPF, nome: 'Maria Souza' },
            { cpf: OTHER_VALID_CPF, email: 'joao.souza@example.com' },
          ],
        });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject([{ cpf: VALID_CPF, nome: 'Maria Souza' }, { cpf: OTHER_VALID_CPF, email: 'joao.souza@example.com' }]);
    });

    it('retorna 400 quando a lista está vazia', async () => {
      const app = await createApp();

      const response = await request(app).put('/users/batch').send({ users: [] });

      expect(response.status).toBe(400);
    });

    it('retorna 404 quando algum CPF da lista não está cadastrado', async () => {
      const app = await createApp();
      await request(app).post('/users').send(validUserPayload());

      const response = await request(app)
        .put('/users/batch')
        .send({
          users: [
            { cpf: VALID_CPF, nome: 'Maria Souza' },
            { cpf: OTHER_VALID_CPF, nome: 'João Souza' },
          ],
        });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /users/:cpf', () => {
    it('remove o usuário e retorna 204', async () => {
      const app = await createApp();
      await request(app).post('/users').send(validUserPayload());

      const response = await request(app).delete(`/users/${VALID_CPF}`);

      expect(response.status).toBe(204);

      const getResponse = await request(app).get(`/users/${VALID_CPF}`);
      expect(getResponse.status).toBe(404);
    });

    it('retorna 404 quando o usuário não existe', async () => {
      const app = await createApp();

      const response = await request(app).delete(`/users/${VALID_CPF}`);

      expect(response.status).toBe(404);
    });

    it('retorna 400 quando o CPF é malformado', async () => {
      const app = await createApp();

      const response = await request(app).delete('/users/123');

      expect(response.status).toBe(400);
    });
  });
});
