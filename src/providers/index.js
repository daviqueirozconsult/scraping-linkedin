import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import * as mock from './mockLinkedInProvider.js';
import * as linkedInApi from './linkedInApiProvider.js';

const registry = {
  mock,
  linkedin_api: linkedInApi,
};

export function getProfileProvider() {
  const name = env.profileProvider;
  const mod = registry[name];
  if (!mod?.fetchPublicProfile) {
    logger.error({ name }, 'Provider desconhecido');
    throw new Error(`PROFILE_PROVIDER inválido: ${name}`);
  }
  return mod.fetchPublicProfile;
}
