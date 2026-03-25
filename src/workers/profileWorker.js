import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { BatchJob } from '../models/BatchJob.js';
import { getProfileProvider } from '../providers/index.js';
import { profileQueue } from '../queues/profileQueue.js';
import { enrichProfileSnapshot } from '../services/enrichmentService.js';
import { parseProfileUrl } from '../utils/linkedInUrl.js';
import { createRateLimiter } from '../utils/rateLimiter.js';

const fetchProfile = getProfileProvider();
const throttle = createRateLimiter({
  maxPerWindow: Number(process.env.RATE_MAX_PER_SEC ?? 2),
  windowMs: 1000,
});

async function refreshJobStatus(mongoJobId) {
  const job = await BatchJob.findById(mongoJobId);
  if (!job) return;
  const pending = job.results.filter((r) => r.status === 'pending').length;
  const processing = job.results.filter((r) => r.status === 'processing').length;
  const failed = job.results.filter((r) => r.status === 'failed').length;
  const completed = job.results.filter((r) => r.status === 'completed').length;
  const total = job.results.length;

  let status = job.status;
  if (pending === 0 && processing === 0) {
    if (failed === total) status = 'failed';
    else if (completed === total) status = 'completed';
    else if (completed > 0 && failed > 0) status = 'partial';
    else status = 'failed';
  } else {
    status = 'running';
  }

  await BatchJob.updateOne({ _id: mongoJobId }, { $set: { status } });
}

profileQueue.process(Number(process.env.WORKER_CONCURRENCY ?? 3), async (bullJob) => {
  const { mongoJobId, urlIndex } = bullJob.data;
  const jobDoc = await BatchJob.findById(mongoJobId);
  if (!jobDoc) {
    logger.warn({ mongoJobId }, 'BatchJob não encontrado');
    return;
  }

  const url = jobDoc.urls[urlIndex];
  const parsed = parseProfileUrl(url);
  if (!parsed.ok) {
    await BatchJob.updateOne(
      { _id: jobDoc._id },
      {
        $set: {
          [`results.${urlIndex}.status`]: 'failed',
          [`results.${urlIndex}.error`]: {
            message: parsed.error,
            code: 'INVALID_URL',
            at: new Date(),
          },
        },
        $inc: { [`results.${urlIndex}.attempts`]: 1 },
      }
    );
    await refreshJobStatus(mongoJobId);
    return;
  }

  await BatchJob.updateOne(
    { _id: jobDoc._id },
    {
      $set: {
        [`results.${urlIndex}.normalizedUrl`]: parsed.normalizedUrl,
        [`results.${urlIndex}.status`]: 'processing',
      },
    }
  );
  await refreshJobStatus(mongoJobId);

  await throttle();
  const res = await fetchProfile({
    normalizedUrl: parsed.normalizedUrl,
    slug: parsed.slug,
    jobId: jobDoc.externalJobId,
  });

  if (res.status === 'ok' && res.profile) {
    const enriched = enrichProfileSnapshot(res.profile);
    await BatchJob.updateOne(
      { _id: jobDoc._id },
      {
        $set: {
          [`results.${urlIndex}.status`]: 'completed',
          [`results.${urlIndex}.profile`]: enriched,
          [`results.${urlIndex}.error`]: null,
        },
        $inc: { [`results.${urlIndex}.attempts`]: 1 },
      }
    );
  } else {
    const err = res.error ?? { code: 'UNKNOWN', message: 'Falha desconhecida' };
    await BatchJob.updateOne(
      { _id: jobDoc._id },
      {
        $set: {
          [`results.${urlIndex}.status`]: 'failed',
          [`results.${urlIndex}.error`]: {
            message: err.message,
            code: err.code,
            at: new Date(),
          },
        },
        $inc: { [`results.${urlIndex}.attempts`]: 1 },
      }
    );
    throw new Error(err.message);
  }

  await refreshJobStatus(mongoJobId);
});

async function main() {
  await mongoose.connect(env.mongodbUri);
  logger.info(
    { concurrency: process.env.WORKER_CONCURRENCY ?? 3 },
    'Worker profile-fetch ativo'
  );
}

main().catch((err) => {
  logger.error({ err }, 'Worker encerrado com erro');
  process.exit(1);
});
