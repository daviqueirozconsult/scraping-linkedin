import { env } from '../config/env.js';

let cursor = 0;

/**
 * Retorna próximo proxy do pool (round-robin). Use apenas em integrações licenciadas.
 */
export function nextProxyUrl() {
  if (!env.proxyUrls.length) return null;
  const url = env.proxyUrls[cursor % env.proxyUrls.length];
  cursor += 1;
  return url;
}
