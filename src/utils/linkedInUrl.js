const PROFILE_PATH = /^\/in\/([^/?#]+)\/?$/i;

/**
 * Valida e normaliza URL pública de perfil LinkedIn.
 */
export function parseProfileUrl(input) {
  let u;
  try {
    u = new URL(input.trim());
  } catch {
    return { ok: false, error: 'URL inválida' };
  }
  const host = u.hostname.replace(/^www\./, '');
  if (host !== 'linkedin.com' && host !== 'www.linkedin.com') {
    return { ok: false, error: 'Apenas domínios linkedin.com são aceitos' };
  }
  const path = u.pathname;
  const m = path.match(PROFILE_PATH);
  if (!m) {
    return { ok: false, error: 'Path deve ser /in/<slug>/' };
  }
  const slug = m[1];
  const normalizedUrl = `https://www.linkedin.com/in/${slug}/`;
  return { ok: true, normalizedUrl, slug };
}
