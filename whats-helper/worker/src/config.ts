import { z } from 'zod';
import 'dotenv/config';

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string(),
  REDIS_URL: z.string(),
  EVOLUTION_API_URL: z.string(),
  EVOLUTION_API_KEY: z.string(),
  WORKER_API_KEY: z.string(),
  AI_GATEWAY_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string(),
});

export const config = envSchema.parse(process.env);
export type Config = z.infer<typeof envSchema>;
