import { logger } from '../config/logger.js';

/**
 * Stub para integração com produtos LinkedIn aprovados (OAuth, escopos contratados).
 * Não implementa chamadas reais: preencha com o fluxo do seu app e endpoints permitidos.
 */
export async function fetchPublicProfile(ctx) {
  logger.warn(
    { slug: ctx.slug },
    'linkedInApiProvider: stub — configure credenciais e endpoints do produto aprovado'
  );
  return {
    status: 'error',
    error: {
      code: 'NOT_CONFIGURED',
      message:
        'Provider API oficial não configurado. Use PROFILE_PROVIDER=mock ou implemente o fluxo OAuth/campos permitidos.',
    },
  };
}
