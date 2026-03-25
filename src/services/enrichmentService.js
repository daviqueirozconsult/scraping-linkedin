/**
 * Pós-processamento opcional: normalização de nomes de empresa, deduplicação, etc.
 */
export function enrichProfileSnapshot(profile) {
  if (!profile?.currentCompany) {
    return { ...profile, enrichment: { companyNormalized: null } };
  }
  const companyNormalized = profile.currentCompany.trim().toLowerCase();
  return {
    ...profile,
    enrichment: {
      companyNormalized,
      version: 1,
    },
  };
}
