import Queue from 'bull';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const profileQueue = new Queue('profile-fetch', env.redisUrl, {
  defaultJobOptions: {
    attempts: 5,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});

profileQueue.on('error', (err) => {
  logger.error({ err }, 'Erro na fila Bull');
});

export { profileQueue };
