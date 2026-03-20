import type { FastifyRequest, FastifyReply } from 'fastify';
import { config } from '../config.js';

export async function authMiddleware(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== config.WORKER_API_KEY) {
    reply.code(401).send({ error: 'Unauthorized' });
  }
}
