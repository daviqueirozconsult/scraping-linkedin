import { randomUUID } from 'crypto';
import { BatchJob } from '../models/BatchJob.js';
import { env } from '../config/env.js';
import { parseProfileUrl } from '../utils/linkedInUrl.js';
import { profileQueue } from '../queues/profileQueue.js';

export async function createBatchJob(urls) {
  const externalJobId = randomUUID();
  const results = urls.map((url) => {
    const parsed = parseProfileUrl(url);
    if (!parsed.ok) {
      return {
        url,
        normalizedUrl: '',
        status: 'failed',
        profile: null,
        error: { message: parsed.error, code: 'INVALID_URL', at: new Date() },
        attempts: 0,
      };
    }
    return {
      url,
      normalizedUrl: parsed.normalizedUrl,
      status: 'pending',
      profile: null,
      error: undefined,
      attempts: 0,
    };
  });

  const doc = await BatchJob.create({
    externalJobId,
    status: 'queued',
    urls,
    results,
    meta: { provider: env.profileProvider },
  });

  for (let i = 0; i < results.length; i++) {
    if (results[i].status === 'pending') {
      await profileQueue.add(
        'fetch-one',
        {
          mongoJobId: doc._id.toString(),
          urlIndex: i,
        },
        { jobId: `${externalJobId}:${i}` }
      );
    }
  }

  const allInvalid = results.every((r) => r.status === 'failed');
  if (allInvalid) {
    await BatchJob.updateOne(
      { _id: doc._id },
      { $set: { status: 'failed' } }
    );
  }

  return BatchJob.findById(doc._id);
}

export async function getJobByExternalId(externalJobId) {
  return BatchJob.findOne({ externalJobId }).lean();
}
