import { Queue, Worker as BullWorker } from 'bullmq';
import { Redis } from 'ioredis';
import { config } from '../config.js';

let connection: Redis | null = null;

export function getRedisConnection(): Redis {
  if (!connection) {
    connection = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
  }
  return connection;
}

export const MESSAGE_QUEUE_NAME = 'message-processing';

export function createMessageQueue(): Queue {
  return new Queue(MESSAGE_QUEUE_NAME, { connection: getRedisConnection() as any });
}

export function createMessageWorker(
  processor: (job: { data: unknown }) => Promise<void>
): BullWorker {
  return new BullWorker(MESSAGE_QUEUE_NAME, processor, {
    connection: getRedisConnection() as any,
    concurrency: 5,
  });
}
