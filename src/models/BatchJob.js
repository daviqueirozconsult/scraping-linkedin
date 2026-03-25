import mongoose from 'mongoose';

const profileResultSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    normalizedUrl: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    profile: { type: mongoose.Schema.Types.Mixed, default: null },
    error: {
      message: String,
      code: String,
      at: Date,
    },
    attempts: { type: Number, default: 0 },
  },
  { _id: false }
);

const batchJobSchema = new mongoose.Schema(
  {
    externalJobId: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['queued', 'running', 'completed', 'failed', 'partial'],
      default: 'queued',
      index: true,
    },
    urls: [{ type: String, required: true }],
    results: { type: [profileResultSchema], default: [] },
    meta: {
      provider: String,
    },
  },
  { timestamps: true }
);

batchJobSchema.index({ createdAt: -1 });

export const BatchJob = mongoose.model('BatchJob', batchJobSchema);
