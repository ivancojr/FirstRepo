import { Queue, Worker as BullWorker } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../config.js';

let connection: IORedis | null = null;

export function getRedisConnection(): IORedis {
  if (!connection) {
    connection = new IORedis(config.REDIS_URL, { maxRetriesPerRequest: null });
  }
  return connection;
}

export const MESSAGE_QUEUE_NAME = 'message-processing';

export function createMessageQueue(): Queue {
  return new Queue(MESSAGE_QUEUE_NAME, { connection: getRedisConnection() });
}

export function createMessageWorker(
  processor: (job: { data: unknown }) => Promise<void>
): BullWorker {
  return new BullWorker(MESSAGE_QUEUE_NAME, processor, {
    connection: getRedisConnection(),
    concurrency: 5,
  });
}
