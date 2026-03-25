/**
 * Provider de desenvolvimento: retorna dados estruturados fictícios por slug da URL.
 * Substitua por integração oficial/licenciada em produção.
 */

export async function fetchPublicProfile({ normalizedUrl, slug }) {
  const collectedAt = new Date().toISOString();
  return {
    status: 'ok',
    profile: {
      fullName: `Usuário Exemplo (${slug})`,
      headline: 'Engenheiro de Software | Integração de dados',
      currentCompany: 'Empresa Demo S.A.',
      location: 'São Paulo, Brasil',
      connectionCount: 500,
      profilePictureUrl: 'https://example.com/avatar-placeholder.png',
      experiences: [
        {
          company: 'Empresa Demo S.A.',
          title: 'Engenheiro de Software',
          period: 'Jan 2022 — presente',
        },
        {
          company: 'Startup XYZ',
          title: 'Desenvolvedor Backend',
          period: 'Mar 2019 — Dez 2021',
        },
      ],
      education: [
        {
          school: 'Universidade Exemplo',
          degree: 'Bacharelado em Ciência da Computação',
          period: '2014 — 2018',
        },
      ],
      sourceUrl: normalizedUrl,
      collectedAt,
    },
  };
}
