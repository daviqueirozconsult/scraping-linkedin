import express from 'express';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { jobsRouter } from './routes/jobs.js';

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api', jobsRouter);

async function main() {
  await mongoose.connect(env.mongodbUri);
  logger.info('MongoDB conectado');

  app.listen(env.port, () => {
    logger.info({ port: env.port }, 'API HTTP iniciada');
  });
}

main().catch((err) => {
  logger.error({ err }, 'Falha ao iniciar API');
  process.exit(1);
});
