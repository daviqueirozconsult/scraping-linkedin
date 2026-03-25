import { Router } from 'express';
import { createBatchJob, getJobByExternalId } from '../services/jobService.js';
import { logger } from '../config/logger.js';

export const jobsRouter = Router();

jobsRouter.post('/v1/jobs', async (req, res) => {
  try {
    const { urls } = req.body ?? {};
    if (!Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({ error: 'Informe um array não vazio em "urls"' });
    }
    if (urls.length > 5000) {
      return res.status(400).json({ error: 'Limite de 5000 URLs por lote' });
    }
    const job = await createBatchJob(urls);
    return res.status(202).json({
      jobId: job.externalJobId,
      status: job.status,
      count: job.urls.length,
    });
  } catch (err) {
    logger.error({ err }, 'Erro ao criar job');
    return res.status(500).json({ error: 'Erro interno ao criar job' });
  }
});

jobsRouter.get('/v1/jobs/:jobId', async (req, res) => {
  try {
    const job = await getJobByExternalId(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job não encontrado' });
    }
    return res.json({
      jobId: job.externalJobId,
      status: job.status,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      meta: job.meta,
      results: job.results,
    });
  } catch (err) {
    logger.error({ err }, 'Erro ao buscar job');
    return res.status(500).json({ error: 'Erro interno' });
  }
});
