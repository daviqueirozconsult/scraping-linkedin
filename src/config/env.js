import dotenv from 'dotenv';

dotenv.config();

function required(name, fallback = undefined) {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return v;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  mongodbUri: required('MONGODB_URI', 'mongodb://localhost:27017/linkedin_ingestion'),
  redisUrl: required('REDIS_URL', 'redis://127.0.0.1:6379'),
  profileProvider: process.env.PROFILE_PROVIDER ?? 'mock',
  logLevel: process.env.LOG_LEVEL ?? 'info',
  proxyUrls: (process.env.PROXY_URLS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};
